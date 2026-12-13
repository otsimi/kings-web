import {
    PaymentVerificationData,
    PaymentVerificationOutcome,
    PaymentVerificationError
  } from '../services/models/payment-verification.model';
  
  
  // ==========================================
  // TEST TRANSACTION REFERENCES
  // ==========================================
  
  export const TEST_PAYMENT_REFERENCE =
    'KINGS-VIP-00000000-0000-4000-8000-000000000001';
  
  export const SECOND_TEST_PAYMENT_REFERENCE =
    'KINGS-VIP-00000000-0000-4000-8000-000000000002';
  
  export const THIRD_TEST_PAYMENT_REFERENCE =
    'KINGS-VIP-00000000-0000-4000-8000-000000000003';
  
  export const INVALID_PAYMENT_REFERENCE =
    'INVALID-PAYMENT-REFERENCE';
  
  
  // ==========================================
  // TEST PAYMENT CONFIGURATION
  // ==========================================
  
  export const TEST_PAYMENT_AMOUNT_MINOR = 25000;
  
  export const TEST_PAYMENT_CURRENCY = 'KES';
  
  export const TEST_PAYMENT_MODE = 'test';
  
  export const TEST_PAYMENT_PAID_AT =
    '2026-12-13T06:00:00.000Z';
  
  export const TEST_PAYMENT_VERIFIED_AT =
    '2026-12-13T06:00:05.000Z';
  
  export const TEST_PAYMENT_DURATION_HOURS = 24;
  
  
  // ==========================================
  // PAYMENT FIXTURE OPTIONS
  // ==========================================
  
  export interface TestPaymentOptions {
  
    reference?: string;
  
    paymentMethod?: 'card' | 'mpesa';
  
  }
  
  
  // ==========================================
  // GENERIC PAYMENT FIXTURE FACTORY
  // ==========================================
  
  export function createPaymentVerification(
    outcome: PaymentVerificationOutcome,
    options: TestPaymentOptions = {}
  ): PaymentVerificationData {
  
    const isSuccessful =
      outcome === 'verified' ||
      outcome === 'already_verified';
  
    const wasPaid =
      isSuccessful ||
      outcome === 'reversed';
  
    return {
  
      reference:
        options.reference ?? TEST_PAYMENT_REFERENCE,
  
      outcome,
  
      amountMinor: TEST_PAYMENT_AMOUNT_MINOR,
  
      currency: TEST_PAYMENT_CURRENCY,
  
      paymentMethod:
        options.paymentMethod ?? 'card',
  
      mode: TEST_PAYMENT_MODE,
  
      paidAt:
        wasPaid ? TEST_PAYMENT_PAID_AT : null,
  
      verifiedAt:
        wasPaid ? TEST_PAYMENT_VERIFIED_AT : null
  
    };
  
  }
  
  
  // ==========================================
  // SUCCESSFUL PAYMENT
  // ==========================================
  
  export function createVerifiedPayment(
    options: TestPaymentOptions = {}
  ): PaymentVerificationData {
  
    return createPaymentVerification(
      'verified',
      options
    );
  
  }
  
  
  // ==========================================
  // PREVIOUSLY VERIFIED PAYMENT
  // ==========================================
  
  export function createAlreadyVerifiedPayment(
    options: TestPaymentOptions = {}
  ): PaymentVerificationData {
  
    return createPaymentVerification(
      'already_verified',
      options
    );
  
  }
  
  
  // ==========================================
  // PENDING PAYMENT
  // ==========================================
  
  export function createPendingPayment(
    options: TestPaymentOptions = {}
  ): PaymentVerificationData {
  
    return createPaymentVerification(
      'pending',
      options
    );
  
  }
  
  
  // ==========================================
  // FAILED PAYMENT
  // ==========================================
  
  export function createFailedPayment(
    options: TestPaymentOptions = {}
  ): PaymentVerificationData {
  
    return createPaymentVerification(
      'failed',
      options
    );
  
  }
  
  
  // ==========================================
  // ABANDONED PAYMENT
  // ==========================================
  
  export function createAbandonedPayment(
    options: TestPaymentOptions = {}
  ): PaymentVerificationData {
  
    return createPaymentVerification(
      'abandoned',
      options
    );
  
  }
  
  
  // ==========================================
  // REVERSED PAYMENT
  // ==========================================
  
  export function createReversedPayment(
    options: TestPaymentOptions = {}
  ): PaymentVerificationData {
  
    return createPaymentVerification(
      'reversed',
      options
    );
  
  }
  
  
  // ==========================================
  // M-PESA PAYMENT
  // ==========================================
  
  export function createVerifiedMpesaPayment(
    reference: string = TEST_PAYMENT_REFERENCE
  ): PaymentVerificationData {
  
    return createVerifiedPayment({
  
      reference,
  
      paymentMethod: 'mpesa'
  
    });
  
  }
  
  
  // ==========================================
  // PAYMENT VERIFICATION ERRORS
  // ==========================================
  
  export function createPaymentNetworkError():
    PaymentVerificationError {
  
    return new PaymentVerificationError(
  
      'We could not reach the payment verification service.',
  
      'NETWORK_ERROR'
  
    );
  
  }
  
  
  export function createPaymentAuthenticationError():
    PaymentVerificationError {
  
    return new PaymentVerificationError(
  
      'Please sign in again to verify your payment.',
  
      'AUTHENTICATION_REQUIRED',
  
      401
  
    );
  
  }
  
  
  export function createPaymentNotFoundError():
    PaymentVerificationError {
  
    return new PaymentVerificationError(
  
      'This payment could not be found for your account.',
  
      'PAYMENT_NOT_FOUND',
  
      404
  
    );
  
  }
  
  
  export function createPaymentConflictError():
    PaymentVerificationError {
  
    return new PaymentVerificationError(
  
      'This payment requires further review.',
  
      'PAYMENT_VERIFICATION_CONFLICT',
  
      409
  
    );
  
  }
  
  
  export function createPaymentRateLimitError():
    PaymentVerificationError {
  
    return new PaymentVerificationError(
  
      'Too many verification requests.',
  
      'RATE_LIMITED',
  
      429
  
    );
  
  }
  
  
  export function createPaymentUnavailableError():
    PaymentVerificationError {
  
    return new PaymentVerificationError(
  
      'Payment confirmation is temporarily unavailable.',
  
      'SERVICE_UNAVAILABLE',
  
      503
  
    );
  
  }
  
  
  // ==========================================
  // MOCK SUCCESSFUL HTTP RESPONSE
  // ==========================================
  
  export function createPaymentVerificationResponse(
    payment: PaymentVerificationData
  ): Response {
  
    return new Response(
  
      JSON.stringify({
  
        success: true,
  
        data: payment
  
      }),
  
      {
  
        status: 200,
  
        headers: {
  
          'Content-Type': 'application/json',
  
          'Cache-Control': 'no-store'
  
        }
  
      }
  
    );
  
  }
  
  
  // ==========================================
  // MOCK ERROR HTTP RESPONSE
  // ==========================================
  
  export function createPaymentErrorResponse(
    status: number = 503,
    code: string = 'SERVICE_UNAVAILABLE',
    message: string = 'Payment service unavailable'
  ): Response {
  
    return new Response(
  
      JSON.stringify({
  
        success: false,
  
        error: {
  
          code,
  
          message
  
        }
  
      }),
  
      {
  
        status,
  
        headers: {
  
          'Content-Type': 'application/json',
  
          'Cache-Control': 'no-store'
  
        }
  
      }
  
    );
  
  }
  