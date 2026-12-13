import {
    PaymentVerificationData
  } from './payment-verification.model';
  
  
  // ==========================================
  // ENTITLEMENT SYNCHRONIZATION STATUS
  // ==========================================
  
  export type PaymentEntitlementSyncStatus =
    | 'idle'
    | 'syncing'
    | 'synced'
    | 'inactive'
    | 'expired'
    | 'error'
    | 'cancelled'
    | 'not_required';
  
  
  // ==========================================
  // SYNCHRONIZATION RESULT
  // ==========================================
  
  export interface PaymentEntitlementSyncResult {
  
    reference: string;
  
    paymentOutcome:
      PaymentVerificationData['outcome'];
  
    paymentConfirmed: boolean;
  
    status: PaymentEntitlementSyncStatus;
  
    active: boolean;
  
    expiresAt: string | null;
  
    remainingSeconds: number;
  
    message: string;
  
  }
  
  
  // ==========================================
  // SYNCHRONIZATION CONTEXT
  // ==========================================
  
  export interface PaymentEntitlementSyncContext {
  
    uid: string;
  
    payment: PaymentVerificationData;
  
  }
  