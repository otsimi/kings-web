import {
    TestBed,
    fakeAsync,
    flushMicrotasks,
    tick
  } from '@angular/core/testing';
  
  import { signal } from '@angular/core';
  
  import { AuthService } from './auth.service';
  
  import {
    VipEntitlementApiService
  } from './vip-entitlement-api.service';
  
  import {
    VipEntitlementService
  } from './vip-entitlement.service';
  
  import {
    VipEntitlement
  } from '../services/models/vip-entitlement.model';
  
  import {
    TEST_USER_UID,
    SECOND_TEST_USER_UID,
    createActiveEntitlement,
    createInactiveEntitlement,
    createExpiredEntitlement,
    createExtendedEntitlement
  } from '../testing/vip-entitlement.fixtures';
  
  // ==========================================
  // DEFERRED PROMISE HELPER
  // ==========================================
  
  function createDeferred<T>() {
  
    let resolve!: (value: T) => void;
  
    let reject!: (reason?: unknown) => void;
  
    const promise = new Promise<T>((res, rej) => {
  
      resolve = res;
  
      reject = rej;
  
    });
  
    return {
      promise,
      resolve,
      reject
    };
  
  }
  
  describe('VipEntitlementService', () => {
  
    let service: VipEntitlementService;
  
    let apiSpy: jasmine.Spy;
  
    let monotonicTime: number;
  
    const initialized = signal(false);
  
    const isAuthenticated = signal(false);
  
    const userId = signal<string | null>(null);
  
    // ==========================================
    // TEST INITIALIZATION
    // ==========================================
  
    beforeEach(() => {
  
      initialized.set(false);
  
      isAuthenticated.set(false);
  
      userId.set(null);
  
      monotonicTime = 1000;
  
      spyOn(performance, 'now')
        .and.callFake(() => monotonicTime);
  
      apiSpy = jasmine
        .createSpy('getVipEntitlement')
        .and.callFake(async () => {
  
          return createActiveEntitlement();
  
        });
  
      TestBed.configureTestingModule({
  
        providers: [
  
          VipEntitlementService,
  
          {
            provide: AuthService,
  
            useValue: {
  
              initialized:
                initialized.asReadonly(),
  
              isAuthenticated:
                isAuthenticated.asReadonly(),
  
              userId:
                userId.asReadonly()
  
            }
          },
  
          {
            provide: VipEntitlementApiService,
  
            useValue: {
  
              getVipEntitlement: apiSpy
  
            }
          }
  
        ]
  
      });
  
    });
  
    // ==========================================
    // TEST HELPERS
    // ==========================================
  
    function initializeService(): void {
  
      service = TestBed.inject(
        VipEntitlementService
      );
  
      TestBed.flushEffects();
  
      flushMicrotasks();
  
    }
  
    function login(
      uid: string = TEST_USER_UID
    ): void {
  
      initialized.set(true);
  
      userId.set(uid);
  
      isAuthenticated.set(true);
  
      TestBed.flushEffects();
  
      flushMicrotasks();
  
    }
  
    function logout(): void {
  
      userId.set(null);
  
      isAuthenticated.set(false);
  
      TestBed.flushEffects();
  
      flushMicrotasks();
  
    }
  
    function advanceTime(
      milliseconds: number
    ): void {
  
      monotonicTime += milliseconds;
  
      tick(milliseconds);
  
      TestBed.flushEffects();
  
      flushMicrotasks();
  
    }
  
    // Destroy the service inside fakeAsync
    // so its periodic timer is cleaned up.
  
    function destroyService(): void {
  
      TestBed.resetTestingModule();
  
      flushMicrotasks();
  
    }
  
    // ==========================================
    // TEST 1: SERVICE INITIALIZATION
    // ==========================================
  
    it('should create the service',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          expect(service).toBeTruthy();
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 2: INITIAL IDLE STATE
    // ==========================================
  
    it('should start without an entitlement',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          expect(service.entitlement())
            .toBeNull();
  
          expect(service.loading())
            .toBeFalse();
  
          expect(service.error())
            .toBeNull();
  
          expect(service.remainingSeconds())
            .toBe(0);
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 3: UNAUTHENTICATED ACCESS
    // ==========================================
  
    it('should deny VIP access before authentication',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          initialized.set(true);
  
          TestBed.flushEffects();
  
          flushMicrotasks();
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          expect(apiSpy)
            .not.toHaveBeenCalled();
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 4: AUTOMATIC SYNCHRONIZATION
    // ==========================================
  
    it('should synchronize automatically after login',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          expect(apiSpy)
            .not.toHaveBeenCalled();
  
          login();
  
          expect(apiSpy)
            .toHaveBeenCalledTimes(1);
  
          expect(service.entitlement())
            .not.toBeNull();
  
          expect(service.hasVipAccess())
            .toBeTrue();
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 5: LOADING STATE
    // ==========================================
  
    it('should enter loading state during retrieval',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          const pending =
            createDeferred<VipEntitlement>();
  
          apiSpy.and.returnValue(
            pending.promise
          );
  
          login();
  
          expect(service.loading())
            .toBeTrue();
  
          pending.resolve(
            createActiveEntitlement()
          );
  
          flushMicrotasks();
  
          expect(service.loading())
            .toBeFalse();
  
          expect(service.hasVipAccess())
            .toBeTrue();
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 6: ACTIVE ENTITLEMENT
    // ==========================================
  
    it('should grant access for an active entitlement',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          apiSpy.and.resolveTo(
            createActiveEntitlement()
          );
  
          login();
  
          expect(service.hasVipAccess())
            .toBeTrue();
  
          expect(service.status())
            .toBe('active');
  
          expect(service.entitlement()?.active)
            .toBeTrue();
  
          expect(service.expiresAt())
            .not.toBeNull();
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 7: INACTIVE ENTITLEMENT
    // ==========================================
  
    it('should deny access for an inactive entitlement',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          apiSpy.and.resolveTo(
            createInactiveEntitlement()
          );
  
          login();
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          expect(service.status())
            .toBe('inactive');
  
          expect(service.isInactive())
            .toBeTrue();
  
          expect(service.remainingSeconds())
            .toBe(0);
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 8: EXPIRED ENTITLEMENT
    // ==========================================
  
    it('should deny access for an expired entitlement',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          apiSpy.and.resolveTo(
            createExpiredEntitlement()
          );
  
          login();
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          expect(service.status())
            .toBe('expired');
  
          expect(service.isExpired())
            .toBeTrue();
  
          expect(service.remainingSeconds())
            .toBe(0);
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 9: REMAINING ACCESS TIME
    // ==========================================
  
    it('should calculate remaining VIP access time',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          apiSpy.and.resolveTo(
            createActiveEntitlement(3661)
          );
  
          login();
  
          expect(service.remainingSeconds())
            .toBe(3661);
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 10: COUNTDOWN FORMATTING
    // ==========================================
  
    it('should format the VIP countdown correctly',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          apiSpy.and.resolveTo(
            createActiveEntitlement(3661)
          );
  
          login();
  
          expect(
            service.formattedRemainingTime()
          ).toBe('01:01:01');
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 11: EXTENDED VIP ACCESS
    // ==========================================
  
    it('should support VIP access exceeding 24 hours',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          apiSpy.and.resolveTo(
            createExtendedEntitlement()
          );
  
          login();
  
          expect(service.hasVipAccess())
            .toBeTrue();
  
          expect(service.remainingSeconds())
            .toBe(172800);
  
          expect(
            service.formattedRemainingTime()
          ).toBe('48:00:00');
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 12: COUNTDOWN PROGRESSION
    // ==========================================
  
    it('should update the countdown as time progresses',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          apiSpy.and.resolveTo(
            createActiveEntitlement(60)
          );
  
          login();
  
          expect(service.remainingSeconds())
            .toBe(60);
  
          advanceTime(1000);
  
          expect(service.remainingSeconds())
            .toBe(59);
  
          advanceTime(4000);
  
          expect(service.remainingSeconds())
            .toBe(55);
  
          expect(service.hasVipAccess())
            .toBeTrue();
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 13: AUTOMATIC VIP EXPIRATION
    // ==========================================
  
    it('should revoke VIP access when the entitlement expires',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          apiSpy.and.resolveTo(
            createActiveEntitlement(3)
          );
  
          login();
  
          expect(service.hasVipAccess())
            .toBeTrue();
  
          advanceTime(2000);
  
          expect(service.remainingSeconds())
            .toBe(1);
  
          expect(service.hasVipAccess())
            .toBeTrue();
  
          advanceTime(1000);
  
          expect(service.remainingSeconds())
            .toBe(0);
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          expect(service.isExpired())
            .toBeTrue();
  
          expect(
            service.formattedRemainingTime()
          ).toBe('00:00:00');
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 14: LOGOUT CLEARING
    // ==========================================
  
    it('should clear the entitlement after logout',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          login();
  
          expect(service.hasVipAccess())
            .toBeTrue();
  
          logout();
  
          expect(service.entitlement())
            .toBeNull();
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          expect(service.remainingSeconds())
            .toBe(0);
  
          expect(service.loading())
            .toBeFalse();
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 15: CUSTOMER ACCOUNT ISOLATION
    // ==========================================
  
    it('should prevent VIP access reuse across accounts',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          login(TEST_USER_UID);
  
          expect(service.hasVipAccess())
            .toBeTrue();
  
          const pending =
            createDeferred<VipEntitlement>();
  
          apiSpy.and.returnValue(
            pending.promise
          );
  
          login(SECOND_TEST_USER_UID);
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          expect(service.entitlement())
            .toBeNull();
  
          pending.resolve(
            createInactiveEntitlement()
          );
  
          flushMicrotasks();
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          expect(service.status())
            .toBe('inactive');
  
          expect(apiSpy)
            .toHaveBeenCalledTimes(2);
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 16: STALE RESPONSE PROTECTION
    // ==========================================
  
    it('should ignore stale entitlement responses',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          const firstRequest =
            createDeferred<VipEntitlement>();
  
          apiSpy.and.returnValue(
            firstRequest.promise
          );
  
          login(TEST_USER_UID);
  
          apiSpy.and.resolveTo(
            createInactiveEntitlement()
          );
  
          login(SECOND_TEST_USER_UID);
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          firstRequest.resolve(
            createActiveEntitlement()
          );
  
          flushMicrotasks();
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          expect(service.status())
            .toBe('inactive');
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 17: REQUEST CANCELLATION
    // ==========================================
  
    it('should cancel a previous entitlement refresh',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          const firstRequest =
            createDeferred<VipEntitlement>();
  
          apiSpy.and.returnValue(
            firstRequest.promise
          );
  
          login();
  
          const firstSignal =
            apiSpy.calls.mostRecent()
              .args[0] as AbortSignal;
  
          expect(firstSignal)
            .toBeDefined();
  
          expect(firstSignal.aborted)
            .toBeFalse();
  
          apiSpy.and.resolveTo(
            createInactiveEntitlement()
          );
  
          void service.refresh();
  
          flushMicrotasks();
  
          expect(firstSignal.aborted)
            .toBeTrue();
  
          expect(apiSpy)
            .toHaveBeenCalledTimes(2);
  
          firstRequest.resolve(
            createActiveEntitlement()
          );
  
          flushMicrotasks();
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 18: BACKEND FAILURE
    // ==========================================
  
    it('should deny VIP access when initial retrieval fails',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          apiSpy.and.rejectWith(
            new Error('Service unavailable')
          );
  
          login();
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          expect(service.loading())
            .toBeFalse();
  
          expect(service.error())
            .toBeTruthy();
  
          expect(service.entitlement())
            .toBeNull();
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 19: RECOVERY AFTER FAILURE
    // ==========================================
  
    it('should recover after a successful refresh',
      fakeAsync(() => {
  
        initializeService();
  
        try {
  
          apiSpy.and.rejectWith(
            new Error('Network unavailable')
          );
  
          login();
  
          expect(service.hasVipAccess())
            .toBeFalse();
  
          expect(service.error())
            .toBeTruthy();
  
          apiSpy.and.resolveTo(
            createActiveEntitlement()
          );
  
          void service.refresh();
  
          flushMicrotasks();
  
          expect(service.hasVipAccess())
            .toBeTrue();
  
          expect(service.error())
            .toBeNull();
  
          expect(service.loading())
            .toBeFalse();
  
        } finally {
  
          destroyService();
  
        }
  
      })
    );
  
    // ==========================================
    // TEST 20: SERVICE DESTRUCTION
    // ==========================================
  
    it('should cancel pending requests on destruction',
      fakeAsync(() => {
  
        const clearIntervalSpy =
          spyOn(window, 'clearInterval')
            .and.callThrough();
  
        initializeService();
  
        const pending =
          createDeferred<VipEntitlement>();
  
        apiSpy.and.returnValue(
          pending.promise
        );
  
        login();
  
        const requestSignal =
          apiSpy.calls.mostRecent()
            .args[0] as AbortSignal;
  
        try {
  
          expect(requestSignal)
            .toBeDefined();
  
          expect(requestSignal.aborted)
            .toBeFalse();
  
        } finally {
  
          destroyService();
  
        }
  
        expect(requestSignal.aborted)
          .toBeTrue();
  
        expect(clearIntervalSpy)
          .toHaveBeenCalled();
  
        pending.resolve(
          createActiveEntitlement()
        );
  
        flushMicrotasks();
  
      })
    );


// ==========================================
// ADVANCED COUNTDOWN TESTS
// ==========================================

// ADV-01: 24-HOUR BOUNDARY

it('should format exactly 24 hours correctly',
fakeAsync(() => {

  initializeService();

  try {

    apiSpy.and.resolveTo(
      createActiveEntitlement(86400)
    );

    login();

    expect(service.remainingSeconds())
      .toBe(86400);

    expect(service.formattedRemainingTime())
      .toBe('24:00:00');

    advanceTime(1000);

    expect(service.formattedRemainingTime())
      .toBe('23:59:59');

  } finally {

    destroyService();

  }

})
);

// ADV-02: 100-HOUR BOUNDARY

it('should support countdowns exceeding 99 hours',
fakeAsync(() => {

  initializeService();

  try {

    apiSpy.and.resolveTo(
      createActiveEntitlement(360000)
    );

    login();

    expect(service.hasVipAccess())
      .toBeTrue();

    expect(service.remainingSeconds())
      .toBe(360000);

    expect(service.formattedRemainingTime())
      .toBe('100:00:00');

    advanceTime(1000);

    expect(service.formattedRemainingTime())
      .toBe('99:59:59');

  } finally {

    destroyService();

  }

})
);

// ADV-03: ONE SECOND REMAINING

it('should revoke access at the final second',
fakeAsync(() => {

  initializeService();

  try {

    apiSpy.and.resolveTo(
      createActiveEntitlement(1)
    );

    login();

    expect(service.hasVipAccess())
      .toBeTrue();

    expect(service.formattedRemainingTime())
      .toBe('00:00:01');

    advanceTime(1000);

    expect(service.remainingSeconds())
      .toBe(0);

    expect(service.hasVipAccess())
      .toBeFalse();

    expect(service.isExpired())
      .toBeTrue();

  } finally {

    destroyService();

  }

})
);

// ADV-04: NEGATIVE COUNTDOWN PROTECTION

it('should never return negative remaining time',
fakeAsync(() => {

  initializeService();

  try {

    apiSpy.and.resolveTo(
      createActiveEntitlement(2)
    );

    login();

    advanceTime(10000);

    expect(service.remainingSeconds())
      .toBe(0);

    expect(service.formattedRemainingTime())
      .toBe('00:00:00');

    expect(service.hasVipAccess())
      .toBeFalse();

    advanceTime(5000);

    expect(service.remainingSeconds())
      .toBe(0);

  } finally {

    destroyService();

  }

})
);

// ADV-05: DELAYED BROWSER TIMER

it('should account for a large elapsed time jump',
fakeAsync(() => {

  initializeService();

  try {

    apiSpy.and.resolveTo(
      createActiveEntitlement(3600)
    );

    login();

    expect(service.remainingSeconds())
      .toBe(3600);

    // Simulate 30 minutes of elapsed time
    // while browser timers were throttled.

    monotonicTime += 1800000;

    // Trigger only the next scheduled timer.

    tick(1000);

    TestBed.flushEffects();

    flushMicrotasks();

    expect(service.remainingSeconds())
      .toBe(1800);

    expect(service.formattedRemainingTime())
      .toBe('00:30:00');

    expect(service.hasVipAccess())
      .toBeTrue();

    // Simulate another 31 minutes.

    monotonicTime += 1860000;

    tick(1000);

    TestBed.flushEffects();

    flushMicrotasks();

    expect(service.remainingSeconds())
      .toBe(0);

    expect(service.hasVipAccess())
      .toBeFalse();

  } finally {

    destroyService();

  }

})
);

// ADV-06: DEVICE CLOCK MOVES FORWARD

it('should ignore forward device clock changes',
fakeAsync(() => {

  initializeService();

  try {

    apiSpy.and.resolveTo(
      createActiveEntitlement(120)
    );

    login();

    const originalTime = Date.now();

    spyOn(Date, 'now').and.returnValue(
      originalTime + 86400000
    );

    advanceTime(1000);

    expect(service.remainingSeconds())
      .toBe(119);

    expect(service.hasVipAccess())
      .toBeTrue();

  } finally {

    destroyService();

  }

})
);

// ADV-07: DEVICE CLOCK MOVES BACKWARD

it('should ignore backward device clock changes',
fakeAsync(() => {

  initializeService();

  try {

    apiSpy.and.resolveTo(
      createActiveEntitlement(120)
    );

    login();

    const originalTime = Date.now();

    spyOn(Date, 'now').and.returnValue(
      originalTime - 86400000
    );

    advanceTime(1000);

    expect(service.remainingSeconds())
      .toBe(119);

    expect(service.hasVipAccess())
      .toBeTrue();

  } finally {

    destroyService();

  }

})
);

// ==========================================
// ENTITLEMENT RESYNCHRONIZATION TESTS
// ==========================================

// ADV-08: EXTENDED ENTITLEMENT

it('should synchronize an extended VIP entitlement',
  fakeAsync(() => {

    initializeService();

    try {

      apiSpy.and.resolveTo(
        createActiveEntitlement(3600)
      );

      login();

      expect(service.remainingSeconds())
        .toBe(3600);

      advanceTime(10000);

      expect(service.remainingSeconds())
        .toBe(3590);

      // Backend returns a newly extended entitlement.

      apiSpy.and.resolveTo(
        createActiveEntitlement(89990)
      );

      void service.refresh();

      flushMicrotasks();

      expect(service.hasVipAccess())
        .toBeTrue();

      expect(service.remainingSeconds())
        .toBe(89990);

      expect(service.formattedRemainingTime())
        .toBe('24:59:50');

      advanceTime(1000);

      expect(service.remainingSeconds())
        .toBe(89989);

      expect(apiSpy)
        .toHaveBeenCalledTimes(2);

    } finally {

      destroyService();

    }

  })
);

// ADV-09: BACKEND REPORTS EXPIRATION

it('should revoke access when refresh returns expired',
  fakeAsync(() => {

    initializeService();

    try {

      login();

      expect(service.hasVipAccess())
        .toBeTrue();

      apiSpy.and.resolveTo(
        createExpiredEntitlement()
      );

      void service.refresh();

      flushMicrotasks();

      expect(service.hasVipAccess())
        .toBeFalse();

      expect(service.status())
        .toBe('expired');

      expect(service.isExpired())
        .toBeTrue();

      expect(service.remainingSeconds())
        .toBe(0);

    } finally {

      destroyService();

    }

  })
);

// ADV-10: BACKEND REPORTS INACTIVE

it('should revoke access when refresh returns inactive',
  fakeAsync(() => {

    initializeService();

    try {

      login();

      expect(service.hasVipAccess())
        .toBeTrue();

      apiSpy.and.resolveTo(
        createInactiveEntitlement()
      );

      void service.refresh();

      flushMicrotasks();

      expect(service.hasVipAccess())
        .toBeFalse();

      expect(service.isInactive())
        .toBeTrue();

      expect(service.remainingSeconds())
        .toBe(0);

      expect(service.formattedRemainingTime())
        .toBe('00:00:00');

    } finally {

      destroyService();

    }

  })
);

// ADVANCED AUTHENTICATION LIFECYCLE TESTS

  it('should wait until authentication is initialized', fakeAsync(() => {
    initializeService();
    try {
      userId.set(TEST_USER_UID);
      isAuthenticated.set(true);
      TestBed.flushEffects();
      flushMicrotasks();
      expect(apiSpy).not.toHaveBeenCalled();
      expect(service.hasVipAccess()).toBeFalse();
      initialized.set(true);
      TestBed.flushEffects();
      flushMicrotasks();
      expect(apiSpy).toHaveBeenCalledTimes(1);
      expect(service.hasVipAccess()).toBeTrue();
    } finally {
      destroyService();
    }
  }));

  it('should not retrieve entitlement without a UID', fakeAsync(() => {
    initializeService();
    try {
      initialized.set(true);
      isAuthenticated.set(true);
      userId.set(null);
      TestBed.flushEffects();
      flushMicrotasks();
      expect(apiSpy).not.toHaveBeenCalled();
      expect(service.hasVipAccess()).toBeFalse();
      expect(service.entitlement()).toBeNull();
    } finally {
      destroyService();
    }
  }));

  it('should synchronize an existing authenticated session', fakeAsync(() => {
    initialized.set(true);
    isAuthenticated.set(true);
    userId.set(TEST_USER_UID);
    initializeService();
    try {
      expect(apiSpy).toHaveBeenCalledTimes(1);
      expect(service.hasVipAccess()).toBeTrue();
      expect(service.entitlement()).not.toBeNull();
    } finally {
      destroyService();
    }
  }));

  it('should avoid duplicate retrieval for unchanged authentication', fakeAsync(() => {
    initializeService();
    try {
      login(TEST_USER_UID);
      expect(apiSpy).toHaveBeenCalledTimes(1);
      login(TEST_USER_UID);
      login(TEST_USER_UID);
      expect(apiSpy).toHaveBeenCalledTimes(1);
      expect(service.hasVipAccess()).toBeTrue();
    } finally {
      destroyService();
    }
  }));

  it('should ignore pending entitlement after logout', fakeAsync(() => {
    initializeService();
    try {
      const pending = createDeferred<VipEntitlement>();
      apiSpy.and.returnValue(pending.promise);
      login();
      const requestSignal = apiSpy.calls.mostRecent().args[0] as AbortSignal;
      expect(service.loading()).toBeTrue();
      logout();
      expect(requestSignal.aborted).toBeTrue();
      expect(service.loading()).toBeFalse();
      expect(service.entitlement()).toBeNull();
      pending.resolve(createActiveEntitlement());
      flushMicrotasks();
      expect(service.hasVipAccess()).toBeFalse();
      expect(service.entitlement()).toBeNull();
      expect(service.remainingSeconds()).toBe(0);
    } finally {
      destroyService();
    }
  }));

  it('should retrieve a fresh entitlement after login again', fakeAsync(() => {
    initializeService();
    try {
      login(TEST_USER_UID);
      expect(service.hasVipAccess()).toBeTrue();
      logout();
      expect(service.hasVipAccess()).toBeFalse();
      expect(service.entitlement()).toBeNull();
      apiSpy.and.resolveTo(createActiveEntitlement(600));
      login(TEST_USER_UID);
      expect(apiSpy).toHaveBeenCalledTimes(2);
      expect(service.hasVipAccess()).toBeTrue();
      expect(service.remainingSeconds()).toBe(600);
    } finally {
      destroyService();
    }
  }));

// ADVANCED CONCURRENCY AND RECOVERY TESTS

  it('should isolate entitlement across three accounts', fakeAsync(() => {
    initializeService();
    try {
      const requestA = createDeferred<VipEntitlement>();
      const requestB = createDeferred<VipEntitlement>();
      const requestC = createDeferred<VipEntitlement>();
      apiSpy.and.returnValues(requestA.promise, requestB.promise, requestC.promise);
      login(TEST_USER_UID);
      const signalA = apiSpy.calls.mostRecent().args[0] as AbortSignal;
      login(SECOND_TEST_USER_UID);
      const signalB = apiSpy.calls.mostRecent().args[0] as AbortSignal;
      login('third-test-user-uid');
      expect(signalA.aborted).toBeTrue();
      expect(signalB.aborted).toBeTrue();
      expect(apiSpy).toHaveBeenCalledTimes(3);
      expect(service.hasVipAccess()).toBeFalse();
      requestC.resolve(createInactiveEntitlement());
      flushMicrotasks();
      expect(service.isInactive()).toBeTrue();
      requestB.resolve(createActiveEntitlement(86400));
      requestA.resolve(createActiveEntitlement(172800));
      flushMicrotasks();
      expect(service.hasVipAccess()).toBeFalse();
      expect(service.isInactive()).toBeTrue();
      expect(service.remainingSeconds()).toBe(0);
    } finally {
      destroyService();
    }
  }));

  it('should ignore an older successful refresh response', fakeAsync(() => {
    initializeService();
    try {
      login();
      const olderRequest = createDeferred<VipEntitlement>();
      const newerRequest = createDeferred<VipEntitlement>();
      apiSpy.and.returnValues(olderRequest.promise, newerRequest.promise);
      void service.refresh();
      void service.refresh();
      newerRequest.resolve(createActiveEntitlement(600));
      flushMicrotasks();
      expect(service.remainingSeconds()).toBe(600);
      olderRequest.resolve(createActiveEntitlement(86400));
      flushMicrotasks();
      expect(service.remainingSeconds()).toBe(600);
      expect(service.hasVipAccess()).toBeTrue();
      expect(service.loading()).toBeFalse();
      expect(apiSpy).toHaveBeenCalledTimes(3);
    } finally {
      destroyService();
    }
  }));

  it('should ignore an older failed refresh response', fakeAsync(() => {
    initializeService();
    try {
      login();
      const olderRequest = createDeferred<VipEntitlement>();
      apiSpy.and.returnValue(olderRequest.promise);
      void service.refresh();
      apiSpy.and.resolveTo(createActiveEntitlement(1800));
      void service.refresh();
      flushMicrotasks();
      expect(service.hasVipAccess()).toBeTrue();
      expect(service.remainingSeconds()).toBe(1800);
      olderRequest.reject(new Error('Outdated network failure'));
      flushMicrotasks();
      expect(service.hasVipAccess()).toBeTrue();
      expect(service.error()).toBeNull();
      expect(service.loading()).toBeFalse();
      expect(service.remainingSeconds()).toBe(1800);
    } finally {
      destroyService();
    }
  }));

  it('should recover after logout and entitlement failure', fakeAsync(() => {
    initializeService();
    try {
      apiSpy.and.rejectWith(new Error('Entitlement service unavailable'));
      login(TEST_USER_UID);
      expect(service.hasVipAccess()).toBeFalse();
      expect(service.error()).toBeTruthy();
      logout();
      expect(service.entitlement()).toBeNull();
      expect(service.error()).toBeNull();
      expect(service.loading()).toBeFalse();
      apiSpy.and.resolveTo(createActiveEntitlement(7200));
      login(SECOND_TEST_USER_UID);
      expect(service.hasVipAccess()).toBeTrue();
      expect(service.error()).toBeNull();
      expect(service.remainingSeconds()).toBe(7200);
      expect(service.formattedRemainingTime()).toBe('02:00:00');
      expect(apiSpy).toHaveBeenCalledTimes(2);
    } finally {
      destroyService();
    }
  }));

});
