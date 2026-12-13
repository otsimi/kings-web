import {
    Injectable,
    inject,
    signal,
    computed,
    effect,
    untracked,
    DestroyRef
  } from '@angular/core';
  
  import { AuthService } from './auth.service';
  
  import {
    VipEntitlementApiService
  } from './vip-entitlement-api.service';
  
  import {
    VipEntitlement,
    VipEntitlementSnapshot,
    VipEntitlementStatus,
    VipCountdown
  } from './models/vip-entitlement.model';
  
  @Injectable({
    providedIn: 'root'
  })
  export class VipEntitlementService {
  
    private readonly authService =
      inject(AuthService);
  
    private readonly apiService =
      inject(VipEntitlementApiService);
  
    private readonly destroyRef =
      inject(DestroyRef);
  
    private requestVersion = 0;
  
    private requestController:
      AbortController | null = null;
  
    private synchronizedUid: string | null = null;
  
    private readonly ownerUid =
      signal<string | null>(null);
  
    private readonly clockAnchor = signal<{
      serverTimestamp: number;
      monotonicTimestamp: number;
    } | null>(null);
  
    private readonly clockTick =
      signal(performance.now());
  
    // ==========================================
    // INTERNAL STATE
    // ==========================================
  
    private readonly snapshot =
      signal<VipEntitlementSnapshot>({
        state: 'idle',
        entitlement: null,
        error: null,
        lastSyncedAt: null
      });
  
    private readonly ownsEntitlement =
      computed(() => {
  
        const uid = this.authService.userId();
  
        return (
          this.authService.initialized() &&
          this.authService.isAuthenticated() &&
          !!uid &&
          this.ownerUid() === uid
        );
  
      });
  
    // ==========================================
    // PUBLIC STATE
    // ==========================================
  
    readonly state = computed(() =>
      this.ownsEntitlement()
        ? this.snapshot().state
        : 'idle'
    );
  
    readonly entitlement = computed(() =>
      this.ownsEntitlement()
        ? this.snapshot().entitlement
        : null
    );
  
    readonly error = computed(() =>
      this.ownsEntitlement()
        ? this.snapshot().error
        : null
    );
  
    readonly lastSyncedAt = computed(() =>
      this.ownsEntitlement()
        ? this.snapshot().lastSyncedAt
        : null
    );
  
    readonly loading = computed(() =>
      this.state() === 'loading'
    );
  
    readonly expiresAt = computed(() =>
      this.entitlement()?.expiresAt ?? null
    );
  
    // ==========================================
    // ESTIMATED SERVER TIME
    // ==========================================
  
    private readonly estimatedServerTime =
      computed(() => {
  
        const anchor = this.clockAnchor();
  
        if (!anchor) {
          return null;
        }
  
        const elapsed = Math.max(
          0,
          this.clockTick() -
            anchor.monotonicTimestamp
        );
  
        return anchor.serverTimestamp + elapsed;
  
      });
  
    // ==========================================
    // REMAINING VIP ACCESS
    // ==========================================
  
    readonly remainingSeconds = computed(() => {
  
      const entitlement = this.entitlement();
  
      const serverTime =
        this.estimatedServerTime();
  
      if (
        this.state() !== 'ready' ||
        !entitlement?.active ||
        !entitlement.expiresAt ||
        serverTime === null
      ) {
        return 0;
      }
  
      const expiry =
        Date.parse(entitlement.expiresAt);
  
      return Math.max(
        0,
        Math.floor(
          (expiry - serverTime) / 1000
        )
      );
  
    });
  
    readonly hasVipAccess = computed(() =>
      this.state() === 'ready' &&
      this.entitlement()?.active === true &&
      this.remainingSeconds() > 0
    );
  
    readonly status =
      computed<VipEntitlementStatus | null>(() => {
  
        const entitlement = this.entitlement();
  
        if (
          this.state() !== 'ready' ||
          !entitlement
        ) {
          return null;
        }
  
        if (
          entitlement.status === 'active' &&
          !this.hasVipAccess()
        ) {
          return 'expired';
        }
  
        return entitlement.status;
  
      });
  
    readonly isExpired = computed(() =>
      this.status() === 'expired'
    );
  
    readonly isInactive = computed(() =>
      this.status() === 'inactive'
    );
  
    // ==========================================
    // COUNTDOWN
    // ==========================================
  
    readonly countdown = computed<VipCountdown>(() => {
  
      const totalSeconds =
        this.remainingSeconds();
  
      const hours = Math.floor(
        totalSeconds / 3600
      );
  
      const minutes = Math.floor(
        (totalSeconds % 3600) / 60
      );
  
      const seconds =
        totalSeconds % 60;
  
      const formatted = [
        hours,
        minutes,
        seconds
      ]
        .map(value =>
          String(value).padStart(2, '0')
        )
        .join(':');
  
      return {
        totalSeconds,
        hours,
        minutes,
        seconds,
        formatted
      };
  
    });
  
    readonly formattedRemainingTime =
      computed(() => this.countdown().formatted);
  
    // ==========================================
    // AUTHENTICATION SYNCHRONIZATION
    // ==========================================
  
    constructor() {
  
      effect(() => {
  
        const initialized =
          this.authService.initialized();
  
        const authenticated =
          this.authService.isAuthenticated();
  
        const uid =
          this.authService.userId();
  
        untracked(() => {
  
          if (
            !initialized ||
            !authenticated ||
            !uid
          ) {
  
            this.synchronizedUid = null;
  
            this.clear();
  
            return;
  
          }
  
          if (this.synchronizedUid === uid) {
            return;
          }
  
          this.synchronizedUid = uid;
  
          this.clear();
  
          void this.refresh();
  
        });
  
      }, {
        allowSignalWrites: true
      });
  
      // Update the countdown using a monotonic clock.
  
      const timer = setInterval(() => {
  
        this.clockTick.set(
          performance.now()
        );
  
      }, 1000);
  
      this.destroyRef.onDestroy(() => {
  
        clearInterval(timer);
  
        this.clear();
  
      });
  
    }
  
    // ==========================================
    // REFRESH ENTITLEMENT
    // ==========================================
  
    async refresh(): Promise<VipEntitlement | null> {
  
      const uid = this.authService.userId();
  
      if (
        !this.authService.initialized() ||
        !this.authService.isAuthenticated() ||
        !uid
      ) {
  
        this.clear();
  
        return null;
  
      }
  
      this.synchronizedUid = uid;
  
      // Cancel any older request.
  
      this.requestController?.abort();
  
      const controller = new AbortController();
  
      this.requestController = controller;
  
      const version = ++this.requestVersion;
  
      this.ownerUid.set(uid);
  
      this.clockAnchor.set(null);
  
      this.snapshot.set({
        state: 'loading',
        entitlement: null,
        error: null,
        lastSyncedAt: null
      });
  
      const startedAt = performance.now();
  
      try {
  
        const entitlement =
          await this.apiService.getVipEntitlement(
            controller.signal
          );
  
        if (
          !this.isCurrentRequest(
            version,
            uid,
            controller
          )
        ) {
          return null;
        }
  
        const receivedAt =
          performance.now();
  
        const requestDuration =
          Math.max(0, receivedAt - startedAt);
  
        // Conservative estimate that avoids
        // extending access due to network latency.
  
        this.clockAnchor.set({
  
          serverTimestamp:
            Date.parse(entitlement.serverTime) +
            requestDuration,
  
          monotonicTimestamp: receivedAt
  
        });
  
        this.clockTick.set(receivedAt);
  
        this.snapshot.set({
          state: 'ready',
          entitlement,
          error: null,
          lastSyncedAt: Date.now()
        });
  
        return entitlement;
  
      } catch {
  
        if (
          !this.isCurrentRequest(
            version,
            uid,
            controller
          )
        ) {
          return null;
        }
  
        this.clockAnchor.set(null);
  
        this.snapshot.set({
          state: 'error',
          entitlement: null,
          error:
            'Unable to verify VIP access. Please try again.',
          lastSyncedAt: null
        });
  
        return null;
  
      } finally {
  
        if (this.requestController === controller) {
          this.requestController = null;
        }
  
      }
  
    }
  
    // ==========================================
    // REQUEST OWNERSHIP
    // ==========================================
  
    private isCurrentRequest(
      version: number,
      uid: string,
      controller: AbortController
    ): boolean {
  
      return (
        version === this.requestVersion &&
        !controller.signal.aborted &&
        this.authService.initialized() &&
        this.authService.isAuthenticated() &&
        this.authService.userId() === uid
      );
  
    }
  
    // ==========================================
    // CLEAR ENTITLEMENT
    // ==========================================
  
    clear(): void {
  
      ++this.requestVersion;
  
      this.requestController?.abort();
  
      this.requestController = null;
  
      this.ownerUid.set(null);
  
      this.clockAnchor.set(null);
  
      this.snapshot.set({
        state: 'idle',
        entitlement: null,
        error: null,
        lastSyncedAt: null
      });
  
    }
  
  }
  