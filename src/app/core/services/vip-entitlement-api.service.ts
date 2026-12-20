import { Injectable, inject } from '@angular/core';

import { environment } from '../../../environments/environment';
import { isPaymentEnvironmentValid } from './constants/payment-environment.config';

import { AuthenticatedFetchService } from './authenticated-fetch.service';

import { AuthRecoveryService } from './auth-recovery.service';

import {
  VipEntitlement,
  VipPaymentMode
} from './models/vip-entitlement.model';

@Injectable({
  providedIn: 'root'
})
export class VipEntitlementApiService {
private readonly authRecoveryService = 
inject(AuthRecoveryService);

private readonly authenticatedFetchService = 
inject(AuthenticatedFetchService);

  private readonly requestTimeoutMs = 30_000;

  private readonly endpoint =
    `${environment.payment.apiBaseUrl.replace(/\/+$/, '')}/api/entitlements/vip`;

  // ==========================================
  // RETRIEVE VIP ENTITLEMENT
  // ==========================================

  
// ==========================================
// RETRIEVE VIP ENTITLEMENT
// ==========================================

async getVipEntitlement(
  signal?: AbortSignal
): Promise<VipEntitlement> {

  // Never accept a test entitlement in a production build.
  // Existing VIP access is independent of the new-purchase switch.
  const environmentValid =
  isPaymentEnvironmentValid();

console.info('[VIP_CONFIG_CHECK]', {
  production: environment.production,

  paymentMode: environment.payment.mode,

  sandboxEnabled: environment.payment.sandboxEnabled,

  liveEnabled: environment.payment.liveEnabled,

  productionApiMatches:
    environment.payment.apiBaseUrl ===
    'https://tips-solutions-api.brightonobadia058.workers.dev',

  environmentValid
});

if (!environmentValid) {
  throw new Error('VIP entitlement environment mismatch.');
}

  const controller = new AbortController();

  const abortRequest = (): void => {
    controller.abort();
  };

  signal?.addEventListener(
    'abort',
    abortRequest,
    { once: true }
  );

  if (signal?.aborted) {
    controller.abort();
  }

  const timeout = setTimeout(
    abortRequest,
    this.requestTimeoutMs
  );

  try {

    // ======================================
    // VALIDATE REQUEST STATE
    // ======================================

    controller.signal.throwIfAborted();


    // ======================================
    // CAPTURE AUTHENTICATION SESSION
    // ======================================

    const session =
      await this.authRecoveryService
        .captureSession();

    controller.signal.throwIfAborted();

    this.authRecoveryService
      .assertCurrentSession(session);


    // ======================================
    // EXECUTE AUTHENTICATED REQUEST
    // ======================================

    const response =
      await this.authenticatedFetchService.request(
        this.endpoint,
        {
          method: 'GET',

          retryOnUnauthorized: true,

          timeoutMs: this.requestTimeoutMs,

          signal: controller.signal
        }
      );


    // ======================================
    // VALIDATE AUTHENTICATION SESSION
    // ======================================

    this.authRecoveryService
      .assertCurrentSession(session);

    controller.signal.throwIfAborted();


    // ======================================
    // HANDLE AUTHENTICATION FAILURE
    // ======================================

    if (
      response.status === 401 ||
      response.status === 403
    ) {

      throw new Error(
        'Your session could not be authenticated.'
      );

    }


    // ======================================
    // HANDLE BACKEND FAILURE
    // ======================================

    if (!response.ok) {

      throw new Error(
        'VIP access could not be verified.'
      );

    }


    // ======================================
    // PARSE BACKEND RESPONSE
    // ======================================

    const payload: unknown =
      await response.json();

    const entitlement =
      this.parseResponse(payload);


    // ======================================
    // FINAL SESSION VALIDATION
    // ======================================

    controller.signal.throwIfAborted();

    this.authRecoveryService
      .assertCurrentSession(session);


    // ======================================
    // RETURN VALIDATED ENTITLEMENT
    // ======================================

    return entitlement;

  } finally {

    clearTimeout(timeout);

    signal?.removeEventListener(
      'abort',
      abortRequest
    );

  }

}


  // ==========================================
  // VALIDATE BACKEND RESPONSE
  // ==========================================

  private parseResponse(
    payload: unknown
  ): VipEntitlement {

    if (
      !this.isRecord(payload) ||
      payload['success'] !== true ||
      !this.isRecord(payload['data'])
    ) {
      throw new Error(
        'Invalid VIP entitlement response.'
      );
    }

    const data = payload['data'];

    const active = data['active'];

    const status = data['status'];

    const productId = data['productId'];

    const mode = data['mode'];

    const expiresAt = data['expiresAt'];

    const serverTime = data['serverTime'];

    const remainingSeconds =
      data['remainingSeconds'];

    const durationHours =
      data['durationHours'];

    if (
      typeof active !== 'boolean' ||

      (
        status !== 'active' &&
        status !== 'inactive' &&
        status !== 'expired'
      ) ||

      productId !== 'vip_purchase' ||

      (
        mode !== 'test' &&
        mode !== 'live'
      ) ||

      typeof serverTime !== 'string' ||

      !Number.isFinite(
        Date.parse(serverTime)
      ) ||

      typeof remainingSeconds !== 'number' ||

      !Number.isSafeInteger(remainingSeconds) ||

      remainingSeconds < 0 ||

      durationHours !== 24
    ) {
      throw new Error(
        'Invalid VIP entitlement data.'
      );
    }

    const expectedMode =
      environment.payment.mode as VipPaymentMode;

    if (mode !== expectedMode) {
      throw new Error(
        'VIP entitlement environment mismatch.'
      );
    }

    // ==========================================
    // VALIDATE ENTITLEMENT EXPIRY
    // ==========================================

    if (
      expiresAt !== null &&
      (
        typeof expiresAt !== 'string' ||
        !Number.isFinite(Date.parse(expiresAt))
      )
    ) {
      throw new Error(
        'Invalid VIP entitlement expiry.'
      );
    }

    const serverTimestamp =
      Date.parse(serverTime);

    const expiryTimestamp =
      typeof expiresAt === 'string'
        ? Date.parse(expiresAt)
        : null;

    // ==========================================
    // ACTIVE ENTITLEMENT
    // ==========================================

    if (
      status === 'active' &&
      (
        !active ||
        expiryTimestamp === null ||
        expiryTimestamp <= serverTimestamp ||
        remainingSeconds <= 0
      )
    ) {
      throw new Error(
        'Inconsistent active VIP entitlement.'
      );
    }

    // ==========================================
    // INACTIVE ENTITLEMENT
    // ==========================================

    if (
      status === 'inactive' &&
      (
        active ||
        expiresAt !== null ||
        remainingSeconds !== 0
      )
    ) {
      throw new Error(
        'Inconsistent inactive VIP entitlement.'
      );
    }

    // ==========================================
    // EXPIRED ENTITLEMENT
    // ==========================================

    if (
      status === 'expired' &&
      (
        active ||
        expiryTimestamp === null ||
        expiryTimestamp > serverTimestamp ||
        remainingSeconds !== 0
      )
    ) {
      throw new Error(
        'Inconsistent expired VIP entitlement.'
      );
    }

    return {

      active,

      status,

      productId,

      mode,

      expiresAt,

      serverTime,

      remainingSeconds,

      durationHours

    };

  }

  private isRecord(
    value: unknown
  ): value is Record<string, unknown> {

    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value)
    );

  }

}
