import {
    computed,
    effect,
    inject,
    Injectable,
    signal
  } from '@angular/core';
  
  import {
    AuthService
  } from './auth.service';
  
  import {
    VipEntitlementService
  } from './vip-entitlement.service';
  
  import {
    PaymentVerificationData
  } from './models/payment-verification.model';
  
  import {
    PaymentEntitlementSyncContext,
    PaymentEntitlementSyncResult,
    PaymentEntitlementSyncStatus
  } from './models/payment-entitlement-sync.model';
  
  
  @Injectable({
    providedIn: 'root'
  })
  export class PaymentEntitlementSyncService {
  
    private readonly authService =
      inject(AuthService);
  
    private readonly vipEntitlementService =
      inject(VipEntitlementService);
  
  
    // ==========================================
    // INTERNAL STATE
    // ==========================================
  
    private readonly _status =
      signal<PaymentEntitlementSyncStatus>('idle');
  
    private readonly _result =
      signal<PaymentEntitlementSyncResult | null>(null);
  
    private readonly _error =
      signal<string | null>(null);
  
    private readonly _context =
      signal<PaymentEntitlementSyncContext | null>(null);
  
    private requestVersion = 0;
  
    private activeRequest:
      Promise<PaymentEntitlementSyncResult> | null = null;
  
  
    // ==========================================
    // PUBLIC READONLY STATE
    // ==========================================
  
    readonly status =
      this._status.asReadonly();
  
    readonly result =
      this._result.asReadonly();
  
    readonly error =
      this._error.asReadonly();
  
  
    // ==========================================
    // COMPUTED STATE
    // ==========================================
  
    readonly syncing = computed(() =>
      this._status() === 'syncing'
    );
  
    readonly synchronized = computed(() =>
      this._status() === 'synced'
    );
  
    readonly paymentConfirmed = computed(() =>
      this._result()?.paymentConfirmed ??
      this.isSuccessfulPayment(
        this._context()?.payment
      )
    );
  
    readonly canRetry = computed(() => {
  
      const context = this._context();
  
      return (
        this._status() === 'error' &&
        context !== null &&
        this.requiresSynchronization(
          context.payment
        ) &&
        this.authService.isAuthenticated() &&
        this.authService.userId() === context.uid
      );
  
    });
  
  
    // ==========================================
    // AUTHENTICATION LIFECYCLE
    // ==========================================
  
    constructor() {
  
      effect(() => {
  
        const uid =
          this.authService.userId();
  
        const authenticated =
          this.authService.isAuthenticated();
  
        const context =
          this._context();
  
        if (
          context &&
          (
            !authenticated ||
            uid !== context.uid
          )
        ) {
  
          this.reset();
  
        }
  
      }, {
        allowSignalWrites: true
      });
  
    }
  
  
    // ==========================================
    // SYNCHRONIZE VERIFIED PAYMENT
    // ==========================================
  
    synchronize(
      payment: PaymentVerificationData,
      expectedUid: string
    ): Promise<PaymentEntitlementSyncResult> {
  
      if (!this.isCurrentCustomer(expectedUid)) {
  
        return Promise.resolve(
          this.createResult(
            payment,
            'cancelled',
            'Your authentication session has changed.'
          )
        );
  
      }
  
      const existingContext =
        this._context();
  
      // Reuse an existing request for the same
      // customer and transaction reference.
  
      if (
        this.activeRequest &&
        this.syncing() &&
        existingContext?.uid === expectedUid &&
        existingContext.payment.reference ===
          payment.reference &&
        existingContext.payment.outcome ===
          payment.outcome
      ) {
  
        return this.activeRequest;
  
      }
  
      const version = ++this.requestVersion;
  
      this.activeRequest = null;
  
      this._error.set(null);
  
      this._result.set(null);
  
      this._context.set({
        uid: expectedUid,
        payment
      });
  
  
      // Pending, failed and abandoned payments
      // must not initiate VIP synchronization.
  
      if (!this.requiresSynchronization(payment)) {
  
        const result = this.createResult(
          payment,
          'not_required',
          'This payment does not require VIP synchronization.'
        );
  
        this._status.set('not_required');
  
        this._result.set(result);
  
        return Promise.resolve(result);
  
      }
  
      this._status.set('syncing');
  
      const request = Promise.resolve().then(() =>
        this.executeSynchronization(
          payment,
          expectedUid,
          version
        )
      );
  
      this.activeRequest = request;
  
      return request;
  
    }
  
  
    // ==========================================
    // EXECUTE SYNCHRONIZATION
    // ==========================================
  
    private async executeSynchronization(
      payment: PaymentVerificationData,
      uid: string,
      version: number
    ): Promise<PaymentEntitlementSyncResult> {
  
      try {
  
        if (!this.isCurrentRequest(uid, version)) {
  
          return this.createCancelledResult(payment);
  
        }
  
        // Retrieve authoritative entitlement.
        // Never grant access using payment data.
  
        await this.vipEntitlementService.refresh();
  
        if (!this.isCurrentRequest(uid, version)) {
  
          return this.createCancelledResult(payment);
  
        }
  
        // The reactive service may handle errors
        // internally instead of throwing them.
  
        const entitlementError =
          this.vipEntitlementService.error();
  
        const entitlement =
          this.vipEntitlementService.entitlement();
  
        if (
          entitlementError ||
          this.vipEntitlementService.loading() ||
          !entitlement
        ) {
  
          return this.handleSyncError(payment);
  
        }
  
        let result: PaymentEntitlementSyncResult;
  
        if (
          this.vipEntitlementService.hasVipAccess()
        ) {
  
          result = this.createResult(
            payment,
            'synced',
            'Your current VIP access has been synchronized.',
            true,
            entitlement.expiresAt,
            this.vipEntitlementService.remainingSeconds()
          );
  
        } else if (
          this.vipEntitlementService.isExpired()
        ) {
  
          result = this.createResult(
            payment,
            'expired',
            'Your current VIP entitlement has expired.',
            false,
            entitlement.expiresAt
          );
  
        } else {
  
          result = this.createResult(
            payment,
            'inactive',
            'No active VIP entitlement was found for your account.'
          );
  
        }
  
        this._status.set(result.status);
  
        this._result.set(result);
  
        this._error.set(null);
  
        return result;
  
      } catch {
  
        if (!this.isCurrentRequest(uid, version)) {
  
          return this.createCancelledResult(payment);
  
        }
  
        return this.handleSyncError(payment);
  
      } finally {
  
        if (version === this.requestVersion) {
  
          this.activeRequest = null;
  
        }
  
      }
  
    }
  
  
    // ==========================================
    // RETRY SYNCHRONIZATION
    // ==========================================
  
    retry():
      Promise<PaymentEntitlementSyncResult | null> {
  
      const context =
        this._context();
  
      if (
        !context ||
        !this.canRetry()
      ) {
  
        return Promise.resolve(null);
  
      }
  
      return this.synchronize(
        context.payment,
        context.uid
      );
  
    }
  
  
    // ==========================================
    // HANDLE SYNCHRONIZATION FAILURE
    // ==========================================
  
    private handleSyncError(
      payment: PaymentVerificationData
    ): PaymentEntitlementSyncResult {
  
      const message =
        this.isSuccessfulPayment(payment)
          ? 'Your payment was confirmed, but VIP access could not be synchronized. Please retry synchronization. No additional payment is required.'
          : 'Your current VIP access could not be synchronized. Please retry.';
  
      const result = this.createResult(
        payment,
        'error',
        message
      );
  
      this._status.set('error');
  
      this._error.set(message);
  
      this._result.set(result);
  
      return result;
  
    }
  
  
    // ==========================================
    // PAYMENT OUTCOME VALIDATION
    // ==========================================
  
    private isSuccessfulPayment(
      payment?: PaymentVerificationData
    ): boolean {
  
      return (
        payment?.outcome === 'verified' ||
        payment?.outcome === 'already_verified'
      );
  
    }
  
  
    private requiresSynchronization(
      payment: PaymentVerificationData
    ): boolean {
  
      return (
        this.isSuccessfulPayment(payment) ||
        payment.outcome === 'reversed'
      );
  
    }
  
  
    // ==========================================
    // CUSTOMER AND REQUEST ISOLATION
    // ==========================================
  
    private isCurrentCustomer(
      uid: string
    ): boolean {
  
      return (
        !!uid &&
        this.authService.isAuthenticated() &&
        this.authService.userId() === uid
      );
  
    }
  
  
    private isCurrentRequest(
      uid: string,
      version: number
    ): boolean {
  
      return (
        version === this.requestVersion &&
        this.isCurrentCustomer(uid)
      );
  
    }
  
  
    // ==========================================
    // RESULT FACTORY
    // ==========================================
  
    private createResult(
      payment: PaymentVerificationData,
      status: PaymentEntitlementSyncStatus,
      message: string,
      active = false,
      expiresAt: string | null = null,
      remainingSeconds = 0
    ): PaymentEntitlementSyncResult {
  
      return {
  
        reference: payment.reference,
  
        paymentOutcome: payment.outcome,
  
        paymentConfirmed:
          this.isSuccessfulPayment(payment),
  
        status,
  
        active,
  
        expiresAt,
  
        remainingSeconds,
  
        message
  
      };
  
    }
  
  
    private createCancelledResult(
      payment: PaymentVerificationData
    ): PaymentEntitlementSyncResult {
  
      return this.createResult(
        payment,
        'cancelled',
        'The synchronization request is no longer current.'
      );
  
    }
  
  
    // ==========================================
    // RESET SYNCHRONIZATION STATE
    // ==========================================
  
    reset(): void {
  
      ++this.requestVersion;
  
      this.activeRequest = null;
  
      this._context.set(null);
  
      this._status.set('idle');
  
      this._result.set(null);
  
      this._error.set(null);
  
    }
  
  }
  