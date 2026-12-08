import { Timestamp } from "firebase-admin/firestore";


// =============================================
// PAYMENT TYPES
// =============================================

export type PaymentProvider = "paystack";

export type PaymentMethod = "mpesa" | "card";

export type PaymentCurrency = "USD" | "KES";

export type PaymentStatus =
  | "pending"
  | "completed"
  | "failed";


// =============================================
// PAYMENT DOCUMENT
// =============================================

export interface PaymentDocument {

  uid: string;

  email: string;

  provider: PaymentProvider;

  paymentMethod: PaymentMethod;

  transactionReference: string;

  productId: string;

  amountMinor: number;

  currency: PaymentCurrency;

  status: PaymentStatus;

  providerTransactionId: string | null;

  createdAt: Timestamp;

  updatedAt: Timestamp;

  verifiedAt: Timestamp | null;

  expiresAt: Timestamp | null;

}


// =============================================
// VIP ENTITLEMENT
// =============================================

export interface VipEntitlement {

  uid: string;

  vipExpiresAt: Timestamp;

  updatedAt: Timestamp;

}


// =============================================
// INITIALIZE PAYMENT REQUEST
// =============================================

export interface InitializePaymentRequest {

  paymentMethod: PaymentMethod;

}


// =============================================
// INITIALIZE PAYMENT RESPONSE
// =============================================

export interface InitializePaymentResponse {

  reference: string;

  authorizationUrl: string;

  amountMinor: number;

  currency: PaymentCurrency;

}


// =============================================
// PAYSTACK API RESPONSE
// =============================================

export interface PaystackResponse<T> {

  status: boolean;

  message: string;

  data: T;

}


// =============================================
// PAYSTACK INITIALIZATION RESPONSE
// =============================================

export interface PaystackInitializationData {

  authorization_url: string;

  access_code: string;

  reference: string;

}


// =============================================
// PAYSTACK VERIFICATION RESPONSE
// =============================================

export interface PaystackVerificationData {

  id: number;

  status: string;

  reference: string;

  amount: number;

  currency: string;

  paid_at: string | null;

  channel: string;

  customer: {

    email: string;

  };

}
