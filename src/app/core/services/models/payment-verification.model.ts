export type PaymentVerificationOutcome =
  | 'verified'
  | 'already_verified'
  | 'pending'
  | 'failed'
  | 'abandoned'
  | 'reversed';

export type PaymentMethod =
  | 'card'
  | 'mpesa';

export type PaymentMode =
  | 'test'
  | 'live';

export interface PaymentVerificationRequest {
  reference: string;
}

export interface PaymentVerificationData {
  reference: string;
  outcome: PaymentVerificationOutcome;
  amountMinor: number;
  currency: 'KES';
  paymentMethod: PaymentMethod;
  mode: PaymentMode;
  paidAt: string | null;
  verifiedAt: string | null;
}

export interface PaymentVerificationSuccessResponse {
  success: true;
  data: PaymentVerificationData;
}

export interface PaymentVerificationErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type PaymentVerificationResponse =
  | PaymentVerificationSuccessResponse
  | PaymentVerificationErrorResponse;

export type PaymentCallbackState =
  | 'initializing'
  | 'verifying'
  | 'success'
  | 'pending'
  | 'failed'
  | 'abandoned'
  | 'reversed'
  | 'authentication_required'
  | 'invalid_reference'
  | 'unavailable'
  | 'error';

export class PaymentVerificationError extends Error {

  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number = 0
  ) {
    super(message);
    this.name = 'PaymentVerificationError';
  }

}

export const PAYMENT_REFERENCE_PATTERN =
  /^KINGS-VIP-[A-Za-z0-9-]{1,100}$/;
