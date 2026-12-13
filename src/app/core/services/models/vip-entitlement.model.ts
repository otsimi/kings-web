
export type VipEntitlementStatus =
  | 'active'
  | 'inactive'
  | 'expired';

export type VipPaymentMode =
  | 'test'
  | 'live';

export type VipEntitlementState =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'error';

// ==========================================
// BACKEND ENTITLEMENT RESPONSE
// ==========================================

export interface VipEntitlement {

  readonly active: boolean;

  readonly status: VipEntitlementStatus;

  readonly productId: 'vip_purchase';

  readonly mode: VipPaymentMode;

  readonly expiresAt: string | null;

  readonly serverTime: string;

  readonly remainingSeconds: number;

  readonly durationHours: 24;

}

// ==========================================
// API RESPONSE
// ==========================================

export interface VipEntitlementApiResponse {

  success: true;

  data: VipEntitlement;

}

// ==========================================
// API ERROR RESPONSE
// ==========================================

export interface VipEntitlementApiError {

  success: false;

  error: {

    code: string;

    message: string;

  };

}

// ==========================================
// FRONTEND STATE
// ==========================================

export interface VipEntitlementSnapshot {

  state: VipEntitlementState;

  entitlement: VipEntitlement | null;

  error: string | null;

  lastSyncedAt: number | null;

}

// ==========================================
// COUNTDOWN
// ==========================================

export interface VipCountdown {

  totalSeconds: number;

  hours: number;

  minutes: number;

  seconds: number;

  formatted: string;

}
