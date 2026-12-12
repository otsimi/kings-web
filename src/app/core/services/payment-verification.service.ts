import { inject, Injectable } from '@angular/core';

import { environment } from '../../../environments/environment';

import { AuthService } from './auth.service';

import {
  PAYMENT_REFERENCE_PATTERN,
  PaymentVerificationData,
  PaymentVerificationError,
  PaymentVerificationOutcome,
  PaymentVerificationRequest
} from './models/payment-verification.model';


@Injectable({
  providedIn: 'root'
})
export class PaymentVerificationService {

  private readonly authService = inject(AuthService);

  private readonly paymentConfig = environment.payment;

  private readonly requestTimeout = 60000;

  private readonly validOutcomes =
    new Set<PaymentVerificationOutcome>([
      'verified',
      'already_verified',
      'pending',
      'failed',
      'abandoned',
      'reversed'
    ]);


  // ==========================================
  // VERIFY PAYMENT
  // ==========================================

  async verifyPayment(
    reference: string
  ): Promise<PaymentVerificationData> {

    this.validateConfiguration();

    this.validateReference(reference);

    await this.authService.waitUntilReady();

    const originalUid = this.authService.userId();

    if (
      !this.authService.isAuthenticated() ||
      !originalUid
    ) {
      throw new PaymentVerificationError(
        'Please sign in to verify your payment.',
        'AUTHENTICATION_REQUIRED',
        401
      );
    }

    let token: string | null;

    try {

      token = await this.authService.getAuthToken(true);

    } catch {

      throw new PaymentVerificationError(
        'Your session could not be authenticated. Please sign in again.',
        'AUTHENTICATION_REQUIRED',
        401
      );

    }

    if (
      !token ||
      this.authService.userId() !== originalUid
    ) {
      throw new PaymentVerificationError(
        'Please sign in to continue.',
        'AUTHENTICATION_REQUIRED',
        401
      );
    }

    const requestBody: PaymentVerificationRequest = {
      reference
    };

    const endpoint =
      `${this.paymentConfig.apiBaseUrl.replace(/\/+$/, '')}` +
      '/api/payments/verify';

    let response: Response;

    try {

      response = await fetch(endpoint, {

        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        },

        body: JSON.stringify(requestBody),

        cache: 'no-store',

        credentials: 'omit',

        redirect: 'error',

        signal: AbortSignal.timeout(
          this.requestTimeout
        )

      });

    } catch {

      throw new PaymentVerificationError(
        'We could not reach the payment verification service. Please retry.',
        'NETWORK_ERROR'
      );

    }

    let payload: unknown;

    try {

      payload = await response.json();

    } catch {

      throw new PaymentVerificationError(
        'The payment service returned an invalid response.',
        'INVALID_SERVER_RESPONSE',
        response.status
      );

    }

    if (
      this.authService.userId() !== originalUid ||
      !this.authService.isAuthenticated()
    ) {
      throw new PaymentVerificationError(
        'Your authentication session has changed.',
        'AUTHENTICATION_REQUIRED',
        401
      );
    }

    if (!response.ok) {

      throw this.createResponseError(
        payload,
        response.status
      );

    }

    if (
      !this.isRecord(payload) ||
      payload['success'] !== true
    ) {
      throw new PaymentVerificationError(
        'The payment verification response is invalid.',
        'INVALID_SERVER_RESPONSE',
        response.status
      );
    }

    return this.validateVerificationData(
      payload['data'],
      reference
    );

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

      url = new URL(
        this.paymentConfig.apiBaseUrl
      );

    } catch {

      throw new PaymentVerificationError(
        'Payment service configuration is invalid.',
        'PAYMENT_CONFIGURATION_ERROR',
        503
      );

    }

    const isLocalhost =
      url.hostname === 'localhost' ||
      url.hostname === '127.0.0.1';

    const validProtocol =
      url.protocol === 'https:' ||
      (
        url.protocol === 'http:' &&
        isLocalhost
      );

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

  private validateReference(
    reference: string
  ): void {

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
      !this.validOutcomes.has(
        outcome as PaymentVerificationOutcome
      )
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
      outcome === 'verified' ||
      outcome === 'already_verified';

    if (
      isSuccessful &&
      (
        paidAt === null ||
        verifiedAt === null
      )
    ) {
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
      verifiedAt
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


  private isRecord(
    value: unknown
  ): value is Record<string, unknown> {

    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value)
    );

  }


  private isNullableTimestamp(
    value: unknown
  ): value is string | null {

    return (
      value === null ||
      (
        typeof value === 'string' &&
        Number.isFinite(Date.parse(value))
      )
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
