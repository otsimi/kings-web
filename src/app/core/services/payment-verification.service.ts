import { inject, Injectable } from '@angular/core';

import { environment } from '../../../environments/environment';

import {
  AuthRecoveryService,
  AuthRecoveryError,
} from './auth-recovery.service';

import {
  AuthenticatedFetchService,
  AuthenticatedFetchError,
} from './authenticated-fetch.service';

import {
  PAYMENT_REFERENCE_PATTERN,
  PaymentVerificationData,
  PaymentVerificationError,
  PaymentVerificationOutcome,
  PaymentVerificationRequest,
} from './models/payment-verification.model';

@Injectable({
  providedIn: 'root',
})
export class PaymentVerificationService {
  private readonly authRecoveryService = inject(AuthRecoveryService);
  private readonly authenticatedFetchService = inject(
    AuthenticatedFetchService
  );
  private readonly paymentConfig = environment.payment;

  private readonly requestTimeout = 60000;

  private readonly validOutcomes = new Set<PaymentVerificationOutcome>([
    'verified',
    'already_verified',
    'pending',
    'failed',
    'abandoned',
    'reversed',
  ]);

  // ==========================================
  // VERIFY PAYMENT
  // ==========================================

  // ==========================================
  // VERIFY PAYMENT
  // ==========================================

  async verifyPayment(reference: string): Promise<PaymentVerificationData> {
    // ========================================
    // VALIDATE CONFIGURATION AND REFERENCE
    // ========================================

    this.validateConfiguration();

    this.validateReference(reference);

    // ========================================
    // REQUEST TIMEOUT
    // ========================================

    const signal = AbortSignal.timeout(this.requestTimeout);

    try {
      // ======================================
      // CAPTURE AUTHENTICATION SESSION
      // ======================================

      const session = await this.authRecoveryService.captureSession();

      signal.throwIfAborted();

      this.authRecoveryService.assertCurrentSession(session);

      // ======================================
      // PREPARE PAYMENT VERIFICATION REQUEST
      // ======================================

      const requestBody: PaymentVerificationRequest = {
        reference,
      };

      const endpoint =
        `${this.paymentConfig.apiBaseUrl.replace(/\/+$/, '')}` +
        '/api/payments/verify';

      // ======================================
      // EXECUTE AUTHENTICATED REQUEST
      // ======================================

      const response = await this.authenticatedFetchService.request(endpoint, {
        method: 'POST',

        body: JSON.stringify(requestBody),

        retryOnUnauthorized: true,

        timeoutMs: this.requestTimeout,

        signal,
      });

      // ======================================
      // VALIDATE AUTHENTICATION SESSION
      // ======================================

      this.authRecoveryService.assertCurrentSession(session);

      signal.throwIfAborted();

      // ======================================
      // HANDLE PERSISTENT AUTHENTICATION ERROR
      // ======================================

      if (response.status === 401) {
        if (response.body) {
          void response.body.cancel().catch(() => {});
        }

        throw new PaymentVerificationError(
          'Your session could not be authenticated. Please sign in again.',
          'AUTHENTICATION_REQUIRED',
          401
        );
      }

      // ======================================
      // PARSE BACKEND RESPONSE
      // ======================================

      let payload: unknown;

      try {
        payload = await response.json();
      } catch {
        signal.throwIfAborted();

        this.authRecoveryService.assertCurrentSession(session);

        throw new PaymentVerificationError(
          'The payment service returned an invalid response.',
          'INVALID_SERVER_RESPONSE',
          response.status
        );
      }

      // ======================================
      // FINAL SESSION VALIDATION
      // ======================================

      signal.throwIfAborted();

      this.authRecoveryService.assertCurrentSession(session);

      // ======================================
      // HANDLE BACKEND ERRORS
      // ======================================

      if (!response.ok) {
        throw this.createResponseError(payload, response.status);
      }

      // ======================================
      // VALIDATE SUCCESS RESPONSE
      // ======================================

      if (!this.isRecord(payload) || payload['success'] !== true) {
        throw new PaymentVerificationError(
          'The payment verification response is invalid.',
          'INVALID_SERVER_RESPONSE',
          response.status
        );
      }

      // ======================================
      // RETURN VALIDATED PAYMENT DATA
      // ======================================

      return this.validateVerificationData(payload['data'], reference);
    } catch (error) {
      // ======================================
      // PRESERVE EXISTING PAYMENT ERRORS
      // ======================================

      if (error instanceof PaymentVerificationError) {
        throw error;
      }

      // ======================================
      // HANDLE AUTHENTICATION RECOVERY ERRORS
      // ======================================

      if (error instanceof AuthRecoveryError) {
        throw new PaymentVerificationError(
          error.message,
          'AUTHENTICATION_REQUIRED',
          401
        );
      }

      // ======================================
      // HANDLE REQUEST TIMEOUT
      // ======================================

      if (
        signal.aborted ||
        (error instanceof AuthenticatedFetchError &&
          error.code === 'REQUEST_TIMEOUT')
      ) {
        throw new PaymentVerificationError(
          'Payment verification timed out. Please retry verification without making another payment.',
          'NETWORK_ERROR'
        );
      }

      // ======================================
      // HANDLE AUTHENTICATED FETCH ERRORS
      // ======================================

      if (error instanceof AuthenticatedFetchError) {
        if (
          error.code === 'UNTRUSTED_API_URL' ||
          error.code === 'INVALID_REQUEST'
        ) {
          throw new PaymentVerificationError(
            'Payment service configuration is invalid.',
            'PAYMENT_CONFIGURATION_ERROR',
            503
          );
        }

        throw new PaymentVerificationError(
          'We could not reach the payment verification service. Please retry verification.',
          'NETWORK_ERROR'
        );
      }

      // ======================================
      // HANDLE UNEXPECTED ERRORS
      // ======================================

      throw new PaymentVerificationError(
        'Unable to confirm your payment at this time. Please retry verification.',
        'NETWORK_ERROR'
      );
    }
  }

  // ==========================================
  // VALIDATE SANDBOX CONFIGURATION
  // ==========================================

  private validateConfiguration(): void {
    if (
      !this.paymentConfig.sandboxEnabled ||
      this.paymentConfig.mode !== 'test'
    ) {
      throw new PaymentVerificationError(
        'Payment verification is currently unavailable.',
        'PAYMENT_VERIFICATION_DISABLED',
        503
      );
    }

    let url: URL;

    try {
      url = new URL(this.paymentConfig.apiBaseUrl);
    } catch {
      throw new PaymentVerificationError(
        'Payment service configuration is invalid.',
        'PAYMENT_CONFIGURATION_ERROR',
        503
      );
    }

    const isLocalhost =
      url.hostname === 'localhost' || url.hostname === '127.0.0.1';

    const validProtocol =
      url.protocol === 'https:' || (url.protocol === 'http:' && isLocalhost);

    if (
      !validProtocol ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== '/'
    ) {
      throw new PaymentVerificationError(
        'Payment service configuration is invalid.',
        'PAYMENT_CONFIGURATION_ERROR',
        503
      );
    }
  }

  // ==========================================
  // VALIDATE TRANSACTION REFERENCE
  // ==========================================

  private validateReference(reference: string): void {
    if (
      typeof reference !== 'string' ||
      !PAYMENT_REFERENCE_PATTERN.test(reference)
    ) {
      throw new PaymentVerificationError(
        'The payment reference is invalid.',
        'INVALID_PAYMENT_REFERENCE',
        400
      );
    }
  }

  // ==========================================
  // VALIDATE BACKEND RESPONSE
  // ==========================================

  private validateVerificationData(
    value: unknown,
    expectedReference: string
  ): PaymentVerificationData {
    if (!this.isRecord(value)) {
      throw this.invalidResponse();
    }

    const outcome = value['outcome'];

    if (
      typeof outcome !== 'string' ||
      !this.validOutcomes.has(outcome as PaymentVerificationOutcome)
    ) {
      throw this.invalidResponse();
    }

    if (
      value['reference'] !== expectedReference ||
      value['mode'] !== this.paymentConfig.mode ||
      value['currency'] !== this.paymentConfig.currency ||
      value['amountMinor'] !== this.paymentConfig.vipAmountMinor
    ) {
      throw this.invalidResponse();
    }

    if (
      value['paymentMethod'] !== 'card' &&
      value['paymentMethod'] !== 'mpesa'
    ) {
      throw this.invalidResponse();
    }

    const paidAt = value['paidAt'];

    const verifiedAt = value['verifiedAt'];

    if (
      !this.isNullableTimestamp(paidAt) ||
      !this.isNullableTimestamp(verifiedAt)
    ) {
      throw this.invalidResponse();
    }

    const isSuccessful =
      outcome === 'verified' || outcome === 'already_verified';

    if (isSuccessful && (paidAt === null || verifiedAt === null)) {
      throw this.invalidResponse();
    }

    return {
      reference: expectedReference,
      outcome: outcome as PaymentVerificationOutcome,
      amountMinor: value['amountMinor'] as number,
      currency: 'KES',
      paymentMethod: value['paymentMethod'],
      mode: 'test',
      paidAt,
      verifiedAt,
    };
  }

  // ==========================================
  // SAFE BACKEND ERROR MAPPING
  // ==========================================

  private createResponseError(
    payload: unknown,
    status: number
  ): PaymentVerificationError {
    let code = 'PAYMENT_VERIFICATION_FAILED';

    if (
      this.isRecord(payload) &&
      this.isRecord(payload['error']) &&
      typeof payload['error']['code'] === 'string'
    ) {
      code = payload['error']['code'];
    }

    if (status === 401) {
      return new PaymentVerificationError(
        'Please sign in again to verify your payment.',
        'AUTHENTICATION_REQUIRED',
        status
      );
    }

    if (status === 404) {
      return new PaymentVerificationError(
        'This payment could not be found for your account.',
        'PAYMENT_NOT_FOUND',
        status
      );
    }

    if (status === 409) {
      return new PaymentVerificationError(
        'This payment requires further review. Please contact support before paying again.',
        code,
        status
      );
    }

    if (status === 429) {
      return new PaymentVerificationError(
        'Too many verification requests. Please wait before retrying.',
        code,
        status
      );
    }

    if (status >= 500) {
      return new PaymentVerificationError(
        'Payment confirmation is temporarily unavailable. Please retry verification.',
        code,
        status
      );
    }

    return new PaymentVerificationError(
      'Your payment could not be verified. Please check your payment reference.',
      code,
      status
    );
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private isNullableTimestamp(value: unknown): value is string | null {
    return (
      value === null ||
      (typeof value === 'string' && Number.isFinite(Date.parse(value)))
    );
  }

  private invalidResponse(): PaymentVerificationError {
    return new PaymentVerificationError(
      'The payment service returned unexpected transaction information.',
      'INVALID_SERVER_RESPONSE',
      502
    );
  }
}
