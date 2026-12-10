export type SandboxPaymentMethod =
  'card' | 'mpesa';

export type SandboxPaymentCurrency =
  'KES';

export interface SandboxPaymentRequest {

  paymentMethod: SandboxPaymentMethod;

}

export interface SandboxPaymentResult {

  reference: string;

  authorizationUrl: string;

  amountMinor: number;

  currency: SandboxPaymentCurrency;

}

export interface SandboxPaymentResponse {

  success: boolean;

  data?: SandboxPaymentResult;

  error?: {

    code: string;

    message: string;

  };

}
