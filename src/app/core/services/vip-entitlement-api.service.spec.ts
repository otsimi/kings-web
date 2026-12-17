import { TestBed } from '@angular/core/testing';

import { signal, computed } from '@angular/core';

import type { User } from 'firebase/auth';

import { AuthService } from './auth.service';

import {
  VipEntitlementApiService
} from './vip-entitlement-api.service';

import {
  environment
} from '../../../environments/environment';

import {
  TEST_USER_UID,
  SECOND_TEST_USER_UID,
  TEST_AUTH_TOKEN,
  createActiveEntitlement,
  createInactiveEntitlement,
  createExpiredEntitlement,
  createExtendedEntitlement,
  createEntitlementResponse,
  createErrorResponse
} from '../testing/vip-entitlement.fixtures';

describe('VipEntitlementApiService', () => {

  let service: VipEntitlementApiService;

  let fetchSpy: jasmine.Spy;

  let getAuthTokenSpy: jasmine.Spy;

  const userId = signal<string | null>(null);

  const isAuthenticated = signal(false);

  const initialized = signal(true);

  const sessionGeneration = signal(0);

const signingOut = signal(false);

const user = computed<User | null>(() => {

  const uid = userId();

  if (!uid || !isAuthenticated()) {
    return null;
  }

  return {
    uid,
    email: `${uid}@example.com`,
    emailVerified: true
  } as User;

});

  const expectedEndpoint =
    `${environment.payment.apiBaseUrl.replace(/\/+$/, '')}` +
    '/api/entitlements/vip';

  // ==========================================
  // TEST INITIALIZATION
  // ==========================================

  beforeEach(() => {

    userId.set(TEST_USER_UID);

  isAuthenticated.set(true);

  initialized.set(true);

  sessionGeneration.set(1);

  signingOut.set(false);

    getAuthTokenSpy = jasmine
      .createSpy('getAuthToken')
      .and.resolveTo(TEST_AUTH_TOKEN);

      const mockAuthService = {

        user: user,
      
        userId: userId.asReadonly(),
      
        isAuthenticated:
          isAuthenticated.asReadonly(),
      
        initialized:
          initialized.asReadonly(),
      
        sessionGeneration:
          sessionGeneration.asReadonly(),
      
        signingOut:
          signingOut.asReadonly(),
      
        getAuthToken: getAuthTokenSpy,
      
        waitUntilReady: jasmine
          .createSpy('waitUntilReady')
          .and.resolveTo(undefined),
      
        isCurrentAuthenticationSession: jasmine
          .createSpy('isCurrentAuthenticationSession')
          .and.callFake((
            expectedUser: User,
            expectedGeneration: number
          ): boolean => {
      
            return (
              initialized() &&
              isAuthenticated() &&
              !signingOut() &&
              user() !== null &&
              user() === expectedUser &&
              userId() === expectedUser.uid &&
              sessionGeneration() === expectedGeneration
            );
      
          })
      
      };

    fetchSpy = spyOn(window, 'fetch');

    fetchSpy.and.callFake(async () => {

      return createEntitlementResponse(
        createActiveEntitlement()
      );

    });

    TestBed.configureTestingModule({

      providers: [

        VipEntitlementApiService,

        {
          provide: AuthService,
          useValue: mockAuthService
        }

      ]

    });

    service = TestBed.inject(
      VipEntitlementApiService
    );

  });

  // ==========================================
  // TEST 1: SERVICE INITIALIZATION
  // ==========================================

  it('should create the service', () => {

    expect(service).toBeTruthy();

  });

  // ==========================================
  // TEST 2: CORRECT ENDPOINT
  // ==========================================

  it('should request the correct VIP endpoint',
    async () => {

      await service.getVipEntitlement();

      expect(fetchSpy).toHaveBeenCalledTimes(1);

      const [url] =
        fetchSpy.calls.mostRecent().args;

      expect(url).toBe(expectedEndpoint);

    }
  );

  // ==========================================
  // TEST 3: HTTP METHOD
  // ==========================================

  it('should use the GET request method',
    async () => {

      await service.getVipEntitlement();

      const options =
        fetchSpy.calls.mostRecent()
          .args[1] as RequestInit;

      expect(options.method).toBe('GET');

    }
  );

  // ==========================================
  // TEST 4: AUTHORIZATION TOKEN
  // ==========================================

  it('should include the Firebase Bearer token',
    async () => {

      await service.getVipEntitlement();

      expect(getAuthTokenSpy)
  .toHaveBeenCalledTimes(1);

expect(getAuthTokenSpy)
  .not.toHaveBeenCalledWith(true);

      const options =
        fetchSpy.calls.mostRecent()
          .args[1] as RequestInit;

      const headers = new Headers(
        options.headers
      );

      expect(
        headers.get('Authorization')
      ).toBe(`Bearer ${TEST_AUTH_TOKEN}`);

      expect(
        headers.get('Accept')
      ).toBe('application/json');

    }
  );

  // ==========================================
  // TEST 5: SECURE REQUEST OPTIONS
  // ==========================================

  it('should disable caching and unsafe redirects',
    async () => {

      await service.getVipEntitlement();

      const options =
        fetchSpy.calls.mostRecent()
          .args[1] as RequestInit;

      expect(options.cache).toBe('no-store');

      expect(options.credentials).toBe('omit');

      expect(options.redirect).toBe('error');

    }
  );

  // ==========================================
  // TEST 6: UNAUTHENTICATED CUSTOMER
  // ==========================================

  it('should reject unauthenticated customers',
    async () => {

      userId.set(null);

      isAuthenticated.set(false);

      await expectAsync(
        service.getVipEntitlement()
      ).toBeRejected();

      expect(fetchSpy).not.toHaveBeenCalled();

    }
  );

  // ==========================================
  // TEST 7: MISSING TOKEN
  // ==========================================

  it('should reject a missing authentication token',
    async () => {

      getAuthTokenSpy.and.resolveTo(null);

      await expectAsync(
        service.getVipEntitlement()
      ).toBeRejected();

      expect(fetchSpy).not.toHaveBeenCalled();

    }
  );

  // ==========================================
  // TEST 8: ACTIVE ENTITLEMENT
  // ==========================================

  it('should retrieve an active VIP entitlement',
    async () => {

      const entitlement =
        createActiveEntitlement();

      fetchSpy.and.resolveTo(
        createEntitlementResponse(entitlement)
      );

      const result =
        await service.getVipEntitlement();

      expect(result).toEqual(entitlement);

      expect(result.active).toBeTrue();

      expect(result.status).toBe('active');

      expect(result.remainingSeconds)
        .toBe(86400);

    }
  );

  // ==========================================
  // TEST 9: INACTIVE ENTITLEMENT
  // ==========================================

  it('should retrieve an inactive VIP entitlement',
    async () => {

      const entitlement =
        createInactiveEntitlement();

      fetchSpy.and.resolveTo(
        createEntitlementResponse(entitlement)
      );

      const result =
        await service.getVipEntitlement();

      expect(result).toEqual(entitlement);

      expect(result.active).toBeFalse();

      expect(result.status).toBe('inactive');

      expect(result.expiresAt).toBeNull();

      expect(result.remainingSeconds).toBe(0);

    }
  );

  // ==========================================
  // TEST 10: EXPIRED ENTITLEMENT
  // ==========================================

  it('should retrieve an expired VIP entitlement',
    async () => {

      const entitlement =
        createExpiredEntitlement();

      fetchSpy.and.resolveTo(
        createEntitlementResponse(entitlement)
      );

      const result =
        await service.getVipEntitlement();

      expect(result).toEqual(entitlement);

      expect(result.active).toBeFalse();

      expect(result.status).toBe('expired');

      expect(result.remainingSeconds).toBe(0);

    }
  );

  // ==========================================
  // TEST 11: EXTENDED VIP ENTITLEMENT
  // ==========================================

  it('should support VIP access exceeding 24 hours',
    async () => {

      const entitlement =
        createExtendedEntitlement();

      fetchSpy.and.resolveTo(
        createEntitlementResponse(entitlement)
      );

      const result =
        await service.getVipEntitlement();

      expect(result.active).toBeTrue();

      expect(result.status).toBe('active');

      expect(result.remainingSeconds)
        .toBe(172800);

      expect(result.durationHours).toBe(24);

    }
  );

  // ==========================================
  // TEST 12: MALFORMED RESPONSE
  // ==========================================

  it('should reject a malformed API response',
    async () => {

      fetchSpy.and.resolveTo(

        new Response(
          JSON.stringify({
            success: true
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json'
            }
          }
        )

      );

      await expectAsync(
        service.getVipEntitlement()
      ).toBeRejected();

    }
  );

  // ==========================================
  // TEST 13: INVALID ENTITLEMENT STATUS
  // ==========================================

  it('should reject an invalid entitlement status',
    async () => {

      const entitlement = {

        ...createActiveEntitlement(),

        status: 'unknown'

      };

      fetchSpy.and.resolveTo(

        new Response(
          JSON.stringify({
            success: true,
            data: entitlement
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json'
            }
          }
        )

      );

      await expectAsync(
        service.getVipEntitlement()
      ).toBeRejected();

    }
  );

  // ==========================================
  // TEST 14: INVALID EXPIRY TIMESTAMP
  // ==========================================

  it('should reject an invalid expiry timestamp',
    async () => {

      const entitlement = {

        ...createActiveEntitlement(),

        expiresAt: 'invalid-date'

      };

      fetchSpy.and.resolveTo(
        createEntitlementResponse(entitlement)
      );

      await expectAsync(
        service.getVipEntitlement()
      ).toBeRejected();

    }
  );

  // ==========================================
  // TEST 15: INCONSISTENT ENTITLEMENT
  // ==========================================

  it('should reject inconsistent active entitlement data',
    async () => {

      const entitlement = {

        ...createActiveEntitlement(),

        active: true,

        expiresAt: null,

        remainingSeconds: 0

      };

      fetchSpy.and.resolveTo(
        createEntitlementResponse(entitlement)
      );

      await expectAsync(
        service.getVipEntitlement()
      ).toBeRejected();

    }
  );

  // ==========================================
  // TEST 16: INCORRECT PRODUCT ID
  // ==========================================

  it('should reject an incorrect VIP product ID',
    async () => {

      const entitlement = {

        ...createActiveEntitlement(),

        productId: 'invalid_product'

      };

      fetchSpy.and.resolveTo(

        new Response(
          JSON.stringify({
            success: true,
            data: entitlement
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json'
            }
          }
        )

      );

      await expectAsync(
        service.getVipEntitlement()
      ).toBeRejected();

    }
  );

  // ==========================================
  // TEST 17: PAYMENT MODE ISOLATION
  // ==========================================

  it('should reject a mismatched payment mode',
    async () => {

      const entitlement = {

        ...createActiveEntitlement(),

        mode:
          environment.payment.mode === 'test'
            ? 'live'
            : 'test'

      };

      fetchSpy.and.resolveTo(

        new Response(
          JSON.stringify({
            success: true,
            data: entitlement
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json'
            }
          }
        )

      );

      await expectAsync(
        service.getVipEntitlement()
      ).toBeRejected();

    }
  );

  // ==========================================
  // TEST 18: HTTP AUTHENTICATION FAILURE
  // ==========================================

  it('should reject an HTTP authentication failure',
  async () => {

    fetchSpy.and.callFake(async () => {

      return createErrorResponse(
        401,
        'INVALID_TOKEN',
        'Invalid or expired authentication token'
      );

    });

    await expectAsync(
      service.getVipEntitlement()
    ).toBeRejected();

    expect(fetchSpy)
      .toHaveBeenCalledTimes(2);

    expect(getAuthTokenSpy)
      .toHaveBeenCalledTimes(2);

    expect(getAuthTokenSpy)
      .toHaveBeenCalledWith(true);

  }
);

  // ==========================================
  // TEST 19: BACKEND AND NETWORK FAILURES
  // ==========================================

  it('should handle backend and network failures',
    async () => {

      fetchSpy.and.resolveTo(

        createErrorResponse(
          503,
          'SERVICE_UNAVAILABLE',
          'Entitlement service unavailable'
        )

      );

      await expectAsync(
        service.getVipEntitlement()
      ).toBeRejected();

      fetchSpy.and.rejectWith(
        new TypeError('Failed to fetch')
      );

      await expectAsync(
        service.getVipEntitlement()
      ).toBeRejected();

    }
  );

  // ==========================================
  // TEST 20: CUSTOMER ACCOUNT ISOLATION
  // ==========================================

  it('should reject a response after account switching',
  async () => {

    fetchSpy.and.callFake(async () => {

      // Simulate switching to another customer
      // while the request is in progress.

      userId.set(SECOND_TEST_USER_UID);

      sessionGeneration.update(
        generation => generation + 1
      );

      return createEntitlementResponse(
        createActiveEntitlement()
      );

    });

    await expectAsync(
      service.getVipEntitlement()
    ).toBeRejected();

    expect(fetchSpy)
      .toHaveBeenCalledTimes(1);

    expect(userId())
      .toBe(SECOND_TEST_USER_UID);

    expect(sessionGeneration())
      .toBe(2);

  }
);

});
