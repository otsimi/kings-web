import {
    Injectable,
    inject
  } from '@angular/core';
  
  import {
    AuthService
  } from './auth.service';
  
  import {
    environment
  } from '../../../environments/environment';
  
  import type {
  
    SandboxPaymentMethod,
  
    SandboxPaymentRequest,
  
    SandboxPaymentResponse,
  
    SandboxPaymentResult
  
  } from './models/payment-sandbox.model';
  
  
  @Injectable({
    providedIn: 'root'
  })
  export class PaymentSandboxService {
  
    private readonly authService =
      inject(AuthService);
  
    private readonly config =
      environment.payment;
  
  
    // ===========================================
    // INITIALIZE TEST PAYMENT
    // ===========================================
  
    async initializeTestPayment(
  
      paymentMethod: SandboxPaymentMethod
  
    ): Promise<SandboxPaymentResult> {
  
      if (
        environment.production ||
        !this.config.sandboxEnabled ||
        this.config.mode !== 'test'
      ) {
  
        throw new Error(
          'Payment sandbox is disabled.'
        );
  
      }
  
      if (
        paymentMethod !== 'card' &&
        paymentMethod !== 'mpesa'
      ) {
  
        throw new Error(
          'Unsupported payment method.'
        );
  
      }
  
      const token =
        await this.authService.getAuthToken(true);
  
      const request: SandboxPaymentRequest = {
  
        paymentMethod
  
      };
  
      const baseUrl =
        this.config.apiBaseUrl.replace(/\/+$/, '');
  
      const response = await fetch(
  
        `${baseUrl}/api/payments/initialize`,
  
        {
  
          method: 'POST',
  
          headers: {
  
            'Content-Type': 'application/json',
  
            'Accept': 'application/json',
  
            'Authorization': `Bearer ${token}`
  
          },
  
          body: JSON.stringify(request),
  
          redirect: 'error',
  
          cache: 'no-store',
  
          signal: AbortSignal.timeout(60000)
  
        }
  
      );
  
      console.info(
  
        '[Payment Sandbox] HTTP status:',
  
        response.status
  
      );
  
      let result: SandboxPaymentResponse;
  
      try {
  
        result = await response.json();
  
      } catch {
  
        throw new Error(
          'Invalid response from payment server.'
        );
  
      }
  
      if (
        !response.ok ||
        result.success !== true ||
        !result.data
      ) {
  
        const code =
          result.error?.code ??
          'PAYMENT_INITIALIZATION_FAILED';
  
        console.error(
          '[Payment Sandbox] Error:',
          code
        );
  
        throw new Error(
  
          result.error?.message ??
          'Unable to initialize payment.'
  
        );
  
      }
  
      this.validatePaymentResponse(
        result.data
      );
  
      return result.data;
  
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
  
        payment.amountMinor !==
          this.config.vipAmountMinor
  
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
  
    private validateCheckoutUrl(
      value: string
    ): URL {
  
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
  
    openCheckout(
      authorizationUrl: string
    ): void {
  
      const url =
        this.validateCheckoutUrl(
          authorizationUrl
        );
  
      window.location.assign(url.href);
  
    }
  
  }
  