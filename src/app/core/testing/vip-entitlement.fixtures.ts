import {
    VipEntitlement
  } from '../services/models/vip-entitlement.model';
  
  // ==========================================
  // TEST CONSTANTS
  // ==========================================
  
  export const TEST_USER_UID =
    'vip-test-customer-001';
  
  export const SECOND_TEST_USER_UID =
    'vip-test-customer-002';
  
  export const TEST_AUTH_TOKEN =
    'mock-firebase-id-token';
  
  export const TEST_SERVER_TIME =
    '2026-12-13T06:00:00.000Z';
  
  export const TEST_SERVER_TIMESTAMP =
    Date.parse(TEST_SERVER_TIME);
  
  export const VIP_DURATION_SECONDS =
    24 * 60 * 60;
  
  // ==========================================
  // ACTIVE ENTITLEMENT
  // ==========================================
  
  export function createActiveEntitlement(
    remainingSeconds: number = VIP_DURATION_SECONDS
  ): VipEntitlement {
  
    return {
  
      active: true,
  
      status: 'active',
  
      productId: 'vip_purchase',
  
      mode: 'test',
  
      expiresAt: new Date(
        TEST_SERVER_TIMESTAMP +
        remainingSeconds * 1000
      ).toISOString(),
  
      serverTime: TEST_SERVER_TIME,
  
      remainingSeconds,
  
      durationHours: 24
  
    };
  
  }
  
  // ==========================================
  // INACTIVE ENTITLEMENT
  // ==========================================
  
  export function createInactiveEntitlement():
    VipEntitlement {
  
    return {
  
      active: false,
  
      status: 'inactive',
  
      productId: 'vip_purchase',
  
      mode: 'test',
  
      expiresAt: null,
  
      serverTime: TEST_SERVER_TIME,
  
      remainingSeconds: 0,
  
      durationHours: 24
  
    };
  
  }
  
  // ==========================================
  // EXPIRED ENTITLEMENT
  // ==========================================
  
  export function createExpiredEntitlement():
    VipEntitlement {
  
    return {
  
      active: false,
  
      status: 'expired',
  
      productId: 'vip_purchase',
  
      mode: 'test',
  
      expiresAt: new Date(
        TEST_SERVER_TIMESTAMP -
        60 * 60 * 1000
      ).toISOString(),
  
      serverTime: TEST_SERVER_TIME,
  
      remainingSeconds: 0,
  
      durationHours: 24
  
    };
  
  }
  
  // ==========================================
  // EXTENDED ENTITLEMENT
  // ==========================================
  
  export function createExtendedEntitlement():
    VipEntitlement {
  
    return createActiveEntitlement(
      48 * 60 * 60
    );
  
  }
  
  // ==========================================
  // SUCCESSFUL API RESPONSE
  // ==========================================
  
  export function createEntitlementResponse(
    entitlement: VipEntitlement
  ): Response {
  
    return new Response(
      JSON.stringify({
        success: true,
        data: entitlement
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
  // FAILED API RESPONSE
  // ==========================================
  
  export function createErrorResponse(
    status: number = 503,
    code: string = 'SERVICE_UNAVAILABLE',
    message: string = 'Service unavailable'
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
  