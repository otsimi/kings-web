import { Injectable, inject } from '@angular/core';

import {
  AuthRecoveryService,
  AuthRecoveryError,
} from './auth-recovery.service';

import {
  AuthenticatedFetchService,
  AuthenticatedFetchError,
} from './authenticated-fetch.service';

import { environment } from '../../../environments/environment';

import type {
  SandboxPaymentMethod,
  SandboxPaymentRequest,
  SandboxPaymentResponse,
  SandboxPaymentResult,
} from './models/payment-sandbox.model';

@Injectable({
  providedIn: 'root',
})
export class PaymentSandboxService {
  private readonly authRecoveryService = inject(AuthRecoveryService);

  private readonly authenticatedFetchService = inject(
    AuthenticatedFetchService
  );

  private readonly requestTimeoutMs = 60_000;

  private readonly config = environment.payment;

  // ===========================================
  // INITIALIZE TEST PAYMENT
  // ===========================================

  // ===========================================
  // INITIALIZE TEST PAYMENT
  // ===========================================

  async initializeTestPayment(
    paymentMethod: SandboxPaymentMethod
  ): Promise<SandboxPaymentResult> {
    // =========================================
    // VALIDATE SANDBOX CONFIGURATION
    // =========================================

    if (
      environment.production ||
      !this.config.sandboxEnabled ||
      this.config.mode !== 'test'
    ) {
      throw new Error('Payment sandbox is disabled.');
    }

    // =========================================
    // VALIDATE PAYMENT METHOD
    // =========================================

    if (paymentMethod !== 'card' && paymentMethod !== 'mpesa') {
      throw new Error('Unsupported payment method.');
    }

    // =========================================
    // REQUEST TIMEOUT
    // =========================================

    const signal = AbortSignal.timeout(this.requestTimeoutMs);

    try {
      // =======================================
      // CAPTURE AUTHENTICATION SESSION
      // =======================================

      const session = await this.authRecoveryService.captureSession();

      signal.throwIfAborted();

      this.authRecoveryService.assertCurrentSession(session);

      // =======================================
      // PREPARE PAYMENT REQUEST
      // =======================================

      const request: SandboxPaymentRequest = {
        paymentMethod,
      };

      const baseUrl = this.config.apiBaseUrl.replace(/\/+$/, '');

      // =======================================
      // INITIALIZE PAYMENT
      // =======================================

      const response = await this.authenticatedFetchService.request(
        `${baseUrl}/api/payments/initialize`,
        {
          method: 'POST',

          body: JSON.stringify(request),

          // IMPORTANT:
          // Payment initialization must never
          // be automatically replayed.

          retryOnUnauthorized: false,

          timeoutMs: this.requestTimeoutMs,

          signal,
        }
      );

      // =======================================
      // VALIDATE CUSTOMER SESSION
      // =======================================

      signal.throwIfAborted();

      this.authRecoveryService.assertCurrentSession(session);

      // =======================================
      // HANDLE AUTHENTICATION FAILURE
      // =======================================

      if (response.status === 401) {
        if (response.body) {
          void response.body.cancel().catch(() => {});
        }

        throw new Error(
          'Your session could not be authenticated. Please sign in again before continuing.'
        );
      }

      // =======================================
      // PARSE PAYMENT RESPONSE
      // =======================================

      let result: SandboxPaymentResponse;

      try {
        result = await response.json();
      } catch {
        signal.throwIfAborted();

        this.authRecoveryService.assertCurrentSession(session);

        throw new Error('Invalid response from payment server.');
      }

      // =======================================
      // FINAL SESSION VALIDATION
      // =======================================

      signal.throwIfAborted();

      this.authRecoveryService.assertCurrentSession(session);

      // =======================================
      // VALIDATE RESPONSE STRUCTURE
      // =======================================

      if (!result || typeof result !== 'object' || Array.isArray(result)) {
        throw new Error('Invalid response from payment server.');
      }

      // =======================================
      // HANDLE BACKEND ERRORS
      // =======================================

      if (!response.ok || result.success !== true || !result.data) {
        throw new Error(
          result.error?.message ?? 'Unable to initialize payment.'
        );
      }

      // =======================================
      // VALIDATE PAYMENT DETAILS
      // =======================================

      this.validatePaymentResponse(result.data);

      // =======================================
      // RETURN INITIALIZED PAYMENT
      // =======================================

      return result.data;
    } catch (error) {
      // =======================================
      // AUTHENTICATION RECOVERY ERRORS
      // =======================================

      if (error instanceof AuthRecoveryError) {
        throw new Error(
          'Your authentication session is no longer valid. Please sign in again.'
        );
      }

      // =======================================
      // REQUEST TIMEOUT
      // =======================================

      if (
        signal.aborted ||
        (error instanceof AuthenticatedFetchError &&
          error.code === 'REQUEST_TIMEOUT')
      ) {
        throw new Error(
          'Payment initialization timed out. The transaction status is uncertain. Do not make another payment if you have already been charged.'
        );
      }

      // =======================================
      // AUTHENTICATED FETCH ERRORS
      // =======================================

      if (error instanceof AuthenticatedFetchError) {
        if (
          error.code === 'UNTRUSTED_API_URL' ||
          error.code === 'INVALID_REQUEST'
        ) {
          throw new Error('Payment service configuration is invalid.');
        }

        throw new Error(
          'Unable to connect to the payment service. Payment initialization was not automatically retried.'
        );
      }

      // =======================================
      // PRESERVE EXISTING PAYMENT ERRORS
      // =======================================

      if (error instanceof Error) {
        throw error;
      }

      throw new Error('Unable to initialize payment.');
    }
  }

  // ===========================================
  // VALIDATE BACKEND RESPONSE
  // ===========================================

  private validatePaymentResponse(payment: SandboxPaymentResult): void {
    if (
      typeof payment.reference !== 'string' ||
      !/^KINGS-VIP-[a-zA-Z0-9-]{1,100}$/.test(payment.reference) ||
      payment.currency !== 'KES' ||
      payment.amountMinor !== this.config.vipAmountMinor
    ) {
      throw new Error('Invalid payment response.');
    }

    this.validateCheckoutUrl(payment.authorizationUrl);
  }

  // ===========================================
  // VALIDATE PAYSTACK CHECKOUT URL
  // ===========================================

  private validateCheckoutUrl(value: string): URL {
    const url = new URL(value);

    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'checkout.paystack.com' ||
      url.username ||
      url.password ||
      url.port
    ) {
      throw new Error('Invalid payment checkout URL.');
    }

    return url;
  }

  // ===========================================
  // OPEN SECURE PAYSTACK CHECKOUT
  // ===========================================

  openCheckout(authorizationUrl: string): void {
    const url = this.validateCheckoutUrl(authorizationUrl);

    window.location.assign(url.href);
  }
}
