import { Injectable, computed, inject } from '@angular/core';

import {
  AuthRecoveryService,
  AuthRecoveryError,
} from './auth-recovery.service';

import {
  AuthenticatedFetchService,
  AuthenticatedFetchError,
} from './authenticated-fetch.service';

import {
  AppSettingsService
} from './app-settings.service';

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

  // ===========================================
  // CORE SERVICES
  // ===========================================

  private readonly authRecoveryService =
    inject(AuthRecoveryService);

  private readonly authenticatedFetchService =
    inject(AuthenticatedFetchService);

  private readonly appSettingsService =
    inject(AppSettingsService);


  // ===========================================
  // PAYMENT CONFIGURATION
  // ===========================================

  private readonly requestTimeoutMs = 60_000;

  private readonly config = environment.payment;


  // ===========================================
  // SANDBOX AVAILABILITY
  // ===========================================

  readonly sandboxEnabled =

    !environment.production &&

    this.config.sandboxEnabled &&

    this.config.mode === 'test';


  // ===========================================
  // REMOTE VIP PURCHASE AVAILABILITY
  // ===========================================

  readonly vipPurchasesEnabled =
    this.appSettingsService.vipPurchasesEnabled;


  // ===========================================
  // EFFECTIVE PAYMENT AVAILABILITY
  // ===========================================

  readonly canInitializePayment = computed(() =>

    this.sandboxEnabled &&

    this.vipPurchasesEnabled()

  );


  // ===========================================
  // PURCHASE AVAILABILITY MESSAGE
  // ===========================================

  readonly purchaseAvailabilityMessage = computed(() => {

    if (environment.production) {

      return 'VIP purchases are not yet available on the website. Please check back soon.';
    
    }
    
    if (!this.sandboxEnabled) {
    
      return 'Payment sandbox is disabled.';
    
    }

    if (this.appSettingsService.maintenanceMode()) {

      return 'VIP purchases are temporarily unavailable during maintenance.';

    }

    if (!this.appSettingsService.isServerReady()) {

      return 'Unable to confirm VIP purchase availability. Please try again shortly.';

    }

    if (!this.appSettingsService.vipEnabled()) {

      return 'VIP purchases are temporarily unavailable. Please check back shortly.';

    }

    if (!this.vipPurchasesEnabled()) {

      return 'VIP purchases are currently unavailable.';

    }

    return '';

  });


  // ===========================================
  // ASSERT PAYMENT AVAILABILITY
  // ===========================================

  private assertPaymentAvailable(): void {

    if (!this.canInitializePayment()) {

      throw new Error(

        this.purchaseAvailabilityMessage() ||

        'VIP purchases are currently unavailable.'

      );

    }

  }


  // ===========================================
  // INITIALIZE TEST PAYMENT
  // ===========================================

  async initializeTestPayment(

    paymentMethod: SandboxPaymentMethod

  ): Promise<SandboxPaymentResult> {

    // =========================================
    // VALIDATE SANDBOX CONFIGURATION
    // =========================================

    if (!this.sandboxEnabled) {

      throw new Error(
        'Payment sandbox is disabled.'
      );

    }


    // =========================================
    // VALIDATE PAYMENT METHOD
    // =========================================

    if (

      paymentMethod !== 'card' &&

      paymentMethod !== 'mpesa'

    ) {

      throw new Error(
        'Unsupported payment method.'
      );

    }


    // =========================================
    // CHECK REMOTE PURCHASE AVAILABILITY
    // =========================================

    this.assertPaymentAvailable();


    // =========================================
    // REQUEST TIMEOUT
    // =========================================

    const signal =
      AbortSignal.timeout(this.requestTimeoutMs);


    try {

      // =======================================
      // CAPTURE AUTHENTICATION SESSION
      // =======================================

      const session =
        await this.authRecoveryService.captureSession();

      signal.throwIfAborted();

      this.authRecoveryService
        .assertCurrentSession(session);


      // =======================================
      // PREPARE PAYMENT REQUEST
      // =======================================

      const request: SandboxPaymentRequest = {

        paymentMethod,

      };

      const baseUrl =
        this.config.apiBaseUrl.replace(/\/+$/, '');


      // =======================================
      // RECHECK PURCHASE AVAILABILITY
      // =======================================

      // Remote settings may have changed while
      // authentication was being resolved.

      this.assertPaymentAvailable();

      signal.throwIfAborted();

      this.authRecoveryService
        .assertCurrentSession(session);


      // =======================================
      // INITIALIZE PAYMENT
      // =======================================

      const response =
        await this.authenticatedFetchService.request(

          `${baseUrl}/api/payments/initialize`,

          {

            method: 'POST',

            body: JSON.stringify(request),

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

      this.authRecoveryService
        .assertCurrentSession(session);


      // =======================================
      // HANDLE AUTHENTICATION FAILURE
      // =======================================

      if (response.status === 401) {

        if (response.body) {

          void response.body.cancel()
            .catch(() => {});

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

        this.authRecoveryService
          .assertCurrentSession(session);

        throw new Error(
          'Invalid response from payment server.'
        );

      }


      // =======================================
      // FINAL SESSION VALIDATION
      // =======================================

      signal.throwIfAborted();

      this.authRecoveryService
        .assertCurrentSession(session);


      // =======================================
      // VALIDATE RESPONSE STRUCTURE
      // =======================================

      if (

        !result ||

        typeof result !== 'object' ||

        Array.isArray(result)

      ) {

        throw new Error(
          'Invalid response from payment server.'
        );

      }


      // =======================================
      // HANDLE BACKEND ERRORS
      // =======================================

      if (

        !response.ok ||

        result.success !== true ||

        !result.data

      ) {

        throw new Error(

          this.resolvePaymentErrorMessage(
            result.error
          )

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

        (

          error instanceof AuthenticatedFetchError &&

          error.code === 'REQUEST_TIMEOUT'

        )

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

          throw new Error(

            'Payment service configuration is invalid.'

          );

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

      throw new Error(
        'Unable to initialize payment.'
      );

    }

  }


  // ===========================================
  // RESOLVE BACKEND PAYMENT ERROR
  // ===========================================

  private resolvePaymentErrorMessage(

    error: SandboxPaymentResponse['error']

  ): string {

    switch (error?.code) {

      case 'VIP_PURCHASES_DISABLED':

        return 'VIP purchases are temporarily unavailable. Please check back shortly.';


      case 'MAINTENANCE_MODE':

        return 'VIP purchases are temporarily unavailable during maintenance.';


      case 'APP_SETTINGS_UNAVAILABLE':

        return 'Unable to confirm VIP purchase availability. Please try again shortly.';


      default:

        return (

          typeof error?.message === 'string' &&

          error.message.trim()

        )

          ? error.message

          : 'Unable to initialize payment.';

    }

  }


  // ===========================================
  // VALIDATE BACKEND RESPONSE
  // ===========================================

  private validatePaymentResponse(

    payment: SandboxPaymentResult

  ): void {

    if (

      typeof payment.reference !== 'string' ||

      !/^KINGS-VIP-[a-zA-Z0-9-]{1,100}$/
        .test(payment.reference) ||

      payment.currency !== 'KES' ||

      payment.amountMinor !== this.config.vipAmountMinor

    ) {

      throw new Error(
        'Invalid payment response.'
      );

    }

    this.validateCheckoutUrl(
      payment.authorizationUrl
    );

  }


  // ===========================================
  // VALIDATE PAYSTACK CHECKOUT URL
  // ===========================================

  private validateCheckoutUrl(value: string): URL {

    if (typeof value !== 'string' || !value.trim()) {

      throw new Error(
        'Invalid payment checkout URL.'
      );

    }

    const url = new URL(value);

    if (

      url.protocol !== 'https:' ||

      url.hostname !== 'checkout.paystack.com' ||

      url.username ||

      url.password ||

      url.port

    ) {

      throw new Error(
        'Invalid payment checkout URL.'
      );

    }

    return url;

  }


  // ===========================================
  // OPEN SECURE PAYSTACK CHECKOUT
  // ===========================================

  openCheckout(authorizationUrl: string): void {

    this.assertPaymentAvailable();
  
    const url =
      this.validateCheckoutUrl(authorizationUrl);
  
    window.location.assign(url.href);
  
  }

}
