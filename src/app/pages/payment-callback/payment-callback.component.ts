import {
  Component,
  computed,
  effect,
  DestroyRef,
  inject,
  OnInit,
  signal
} from '@angular/core';

import { AuthService } from '../../core/services/auth.service';

import { CommonModule } from '@angular/common';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
  PaymentVerificationService
} from '../../core/services/payment-verification.service';

import {
  PAYMENT_REFERENCE_PATTERN,
  PaymentCallbackState,
  PaymentVerificationData,
  PaymentVerificationError
} from '../../core/services/models/payment-verification.model';

import {
  environment
} from '../../../environments/environment';

import {
  isPaymentEnvironmentValid,
  isSandboxMode
} from '../../core/services/constants/payment-environment.config';

import {
  PaymentEntitlementSyncService
} from '../../core/services/payment-entitlement-sync.service';

import {
  VipEntitlementService
} from '../../core/services/vip-entitlement.service';

import {
  PaymentEntitlementSyncResult
} from '../../core/services/models/payment-entitlement-sync.model';


@Component({
  selector: 'app-payment-callback',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './payment-callback.component.html',
  styleUrl: './payment-callback.component.scss'
})
export class PaymentCallbackComponent implements OnInit {

  private readonly authService = inject(AuthService);

  private readonly route = inject(ActivatedRoute);

  private readonly router = inject(Router);

  private readonly destroyRef = inject(DestroyRef);

  private readonly verificationService =
    inject(PaymentVerificationService);

  private readonly config = environment.payment;

  private requestGeneration = 0;

  private destroyed = false;

  private retryTimer:
    ReturnType<typeof setInterval> | undefined;


  // ==========================================
  // COMPONENT STATE
  // ==========================================

  readonly state =
    signal<PaymentCallbackState>('initializing');

  readonly reference =
    signal<string>('');

  readonly result =
    signal<PaymentVerificationData | null>(null);

  readonly errorMessage =
    signal<string>('');

  readonly retryCountdown =
    signal<number>(0);

  readonly sandboxEnabled = isSandboxMode();

  readonly verificationEnabled = isPaymentEnvironmentValid();

  readonly paymentEnvironment = this.verificationEnabled
    ? (this.sandboxEnabled ? 'Sandbox' : 'Live')
    : 'Unavailable';


  // ==========================================
  // COMPUTED STATE
  // ==========================================

  readonly isBusy = computed(() =>

    this.state() === 'initializing' ||
    this.state() === 'verifying'

  );

  readonly isSuccessful = computed(() =>

    this.state() === 'success' && this.paymentConfirmed()

  );

  readonly canRetry = computed(() =>

    (
      this.state() === 'pending' ||
      this.state() === 'error' ||
      this.state() === 'unavailable'
    ) &&
    PAYMENT_REFERENCE_PATTERN.test(
      this.reference()
    ) &&
    this.retryCountdown() === 0 &&
    this.verificationEnabled

  );

  readonly amount = computed(() =>

    (
      this.result()?.amountMinor ??
      this.config.vipAmountMinor
    ) / 100

  );

  readonly paymentMethod = computed(() => {

    const method = this.result()?.paymentMethod;

    if (method === 'card') {
      return 'Card';
    }

    if (method === 'mpesa') {
      return 'M-Pesa';
    }

    return 'Not confirmed';

  });
private readonly paymentEntitlementSyncService =inject(PaymentEntitlementSyncService);

private readonly vipEntitlementService =inject(VipEntitlementService);



  readonly isDuplicateVerification = computed(() =>

    this.result()?.outcome === 'already_verified'

  );


  // ==========================================
  // PAGE TITLES
  // ==========================================

  readonly title = computed(() => {

    switch (this.state()) {

      case 'initializing':
        return 'Preparing verification';

      case 'verifying':
        return 'Verifying your payment';

      case 'success':
        return 'Payment successful';

      case 'pending':
        return 'Payment pending';

      case 'failed':
        return 'Payment failed';

      case 'abandoned':
        return 'Payment not completed';

      case 'reversed':
        return 'Payment reversed';

      case 'authentication_required':
        return 'Sign in required';

      case 'invalid_reference':
        return 'Invalid payment reference';

      case 'unavailable':
        return 'Verification unavailable';

      default:
        return 'Unable to verify payment';

    }

  });


  readonly description = computed(() => {

    switch (this.state()) {

      case 'initializing':
        return 'Preparing your secure payment confirmation.';

      case 'verifying':
        return 'We are securely confirming your transaction. Please wait.';

      case 'success':
        return this.isDuplicateVerification()
          ? 'This payment has already been successfully processed.'
          : 'Your VIP payment has been successfully confirmed.';

      case 'pending':
        return 'Your payment is awaiting confirmation. You can safely retry verification.';

      case 'failed':
        return 'The payment provider reported an unsuccessful transaction.';

      case 'abandoned':
        return 'The payment provider reported that checkout was not completed.';

      case 'reversed':
        return 'This transaction has been reversed. Please contact support for assistance.';

      case 'authentication_required':
        return 'Sign in using the account that initiated this payment.';

      case 'invalid_reference':
        return 'The payment reference is missing or invalid.';

      case 'unavailable':
        return this.errorMessage() ||
          'Payment verification is temporarily unavailable.';

      default:
        return this.errorMessage() ||
          'We could not confirm your transaction.';

    }

  });


  private entitlementRequestVersion = 0;


  
  private readonly verifiedCustomerUid = signal<string | null>(null);
  private readonly verifiedCustomerGeneration = signal<number | null>(null);
  
  readonly entitlementSyncResult =
    signal<PaymentEntitlementSyncResult | null>(null);
  
  readonly entitlementSyncStatus =
    this.paymentEntitlementSyncService.status;
  
  readonly entitlementSyncError =
    this.paymentEntitlementSyncService.error;
  
  readonly entitlementSyncing =
    this.paymentEntitlementSyncService.syncing;
  
  readonly vipRemainingSeconds =
    this.vipEntitlementService.remainingSeconds;
  
  readonly vipRemainingTime =
    this.vipEntitlementService.formattedRemainingTime;
  
  readonly vipExpiresAt =
    this.vipEntitlementService.expiresAt;
  

  // ==========================================
  // COMPONENT LIFECYCLE
  // ==========================================

  constructor() {
    effect(() => {
      const uid = this.verifiedCustomerUid();
      if (uid && (!this.authService.isAuthenticated() ||
          this.authService.signingOut() ||
          this.authService.userId() !== uid ||
          this.authService.sessionGeneration() !== this.verifiedCustomerGeneration())) {
        ++this.requestGeneration;
        this.resetEntitlementSynchronization();
        this.clearRetryTimer();
        this.retryCountdown.set(0);
        this.result.set(null);
        this.state.set('authentication_required');
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {

    this.destroyRef.onDestroy(() => {

      this.destroyed = true;
      this.resetEntitlementSynchronization();

      this.requestGeneration++;

      this.clearRetryTimer();

    });

    this.route.queryParamMap
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(params => {

        this.requestGeneration++;
        this.resetEntitlementSynchronization();

        this.clearRetryTimer();

        this.retryCountdown.set(0);

        this.result.set(null);

        this.reference.set('');

        this.errorMessage.set('');

        const references =
          params.getAll('reference');

        const trxrefs =
          params.getAll('trxref');

        const reference =
          references[0] ??
          trxrefs[0] ??
          '';

        const conflictingReferences =
          references.length > 1 ||
          trxrefs.length > 1 ||
          (
            references.length === 1 &&
            trxrefs.length === 1 &&
            references[0] !== trxrefs[0]
          );

        if (
          conflictingReferences ||
          !PAYMENT_REFERENCE_PATTERN.test(reference)
        ) {

          this.state.set('invalid_reference');

          return;

        }

        this.reference.set(reference);

        if (!this.verificationEnabled) {

          this.state.set('unavailable');

          this.errorMessage.set(
            'Payment verification is currently unavailable.'
          );

          return;

        }

        void this.verify();

      });

  }


  // ==========================================
  // PAYMENT VERIFICATION
  // ==========================================

  private async verify(): Promise<void> {

    const reference = this.reference();

    const generation = ++this.requestGeneration;

    this.resetEntitlementSynchronization();
    this.result.set(null);
    this.state.set('verifying');

    this.errorMessage.set('');

    try {

      await this.authService.waitUntilReady();
      if (!this.isCurrentRequest(generation)) return;
      const uid = this.authService.userId();
      if (!uid || !this.authService.isAuthenticated()) {
        this.state.set('authentication_required');
        return;
      }
      const authGeneration = this.authService.sessionGeneration();
      this.verifiedCustomerUid.set(uid);
      this.verifiedCustomerGeneration.set(authGeneration);
      const result =
        await this.verificationService.verifyPayment(
          reference
        );

      if (!this.isCurrentRequest(generation)) {
        return;
      }

      if (!this.authService.isAuthenticated() ||
          this.authService.signingOut() ||
          this.authService.userId() !== uid ||
          this.authService.sessionGeneration() !== authGeneration) {
        this.resetEntitlementSynchronization();
        this.state.set('authentication_required');
        return;
      }
      this.result.set(result);

      switch (result.outcome) {

        case 'verified':
        case 'already_verified':

          this.state.set('success');

          break;

        case 'pending':

          this.state.set('pending');

          this.startRetryCooldown(10);

          break;

        case 'failed':

          this.state.set('failed');

          break;

        case 'abandoned':

          this.state.set('abandoned');

          break;

        case 'reversed':

          this.state.set('reversed');

          break;

      }

      if (result.outcome === 'verified' || result.outcome === 'already_verified' || result.outcome === 'reversed') {
        await this.synchronizeVerifiedPayment(result, uid);
      }
    } catch (error) {

      if (!this.isCurrentRequest(generation)) {
        return;
      }

      this.handleVerificationError(error);

    }

  }


readonly paymentConfirmed = computed(() => {

  const payment = this.result();

  return (
    this.authService.isAuthenticated() &&
    !this.authService.signingOut() &&
    this.authService.userId() === this.verifiedCustomerUid() &&
    this.authService.sessionGeneration() === this.verifiedCustomerGeneration() &&
    (
      payment?.outcome === 'verified' ||
      payment?.outcome === 'already_verified'
    )
  );

});


readonly vipActivated = computed(() => {

  return (
    this.paymentConfirmed() &&
    this.entitlementSyncStatus() === 'synced' &&
    this.vipEntitlementService.hasVipAccess()
  );

});


readonly canRetryEntitlementSync = computed(() => {

  return (
    (this.paymentEntitlementSyncService.canRetry() || this.entitlementSyncResult()?.status === 'error') &&
    !this.entitlementSyncing() &&
    this.authService.isAuthenticated() &&
    !this.authService.signingOut() &&
    this.authService.userId() === this.verifiedCustomerUid() &&
    this.authService.sessionGeneration() === this.verifiedCustomerGeneration()
  );

});


readonly entitlementSyncMessage = computed(() => {

  if (this.entitlementSyncing()) {

    return 'Synchronizing your current VIP access...';

  }

  if (this.vipActivated()) {

    return 'Your VIP access is active.';

  }

  if (
    this.entitlementSyncStatus() === 'synced' &&
    !this.vipEntitlementService.hasVipAccess()
  ) {

    return 'Your VIP access is no longer active.';

  }

  return this.entitlementSyncResult()?.message ?? '';

});



private async synchronizeVerifiedPayment(
  payment: PaymentVerificationData,
  expectedUid: string
): Promise<void> {

  if (
    this.destroyed ||
    !this.authService.isAuthenticated() ||
    this.authService.userId() !== expectedUid ||
    this.authService.signingOut() ||
    this.authService.sessionGeneration() !== this.verifiedCustomerGeneration()
  ) {
    return;
  }

  const version = ++this.entitlementRequestVersion;

  this.entitlementSyncResult.set(null);

  try {
    const syncResult = await this.paymentEntitlementSyncService.synchronize(payment, expectedUid);
    if (this.isCurrentEntitlementRequest(version, expectedUid) && syncResult.status !== 'cancelled') {
      this.entitlementSyncResult.set(syncResult);
    }
  } catch {
    if (this.isCurrentEntitlementRequest(version, expectedUid)) {
      this.entitlementSyncResult.set({
        reference: payment.reference, paymentOutcome: payment.outcome,
        paymentConfirmed: payment.outcome === 'verified' || payment.outcome === 'already_verified',
        status: 'error', active: false, expiresAt: null, remainingSeconds: 0,
        message: 'VIP synchronization failed. Please retry without paying again.'
      });
    }
  }

}


async retryEntitlementSynchronization(): Promise<void> {

  if (
    this.destroyed ||
    !this.canRetryEntitlementSync()
  ) {
    return;
  }

  const uid = this.authService.userId();

  if (
    !uid ||
    uid !== this.verifiedCustomerUid()
  ) {
    return;
  }

  const payment = this.result();
  if (payment) await this.synchronizeVerifiedPayment(payment, uid);

}


private isCurrentEntitlementRequest(
  version: number,
  expectedUid: string
): boolean {

  return (
    !this.destroyed &&
    version === this.entitlementRequestVersion &&
    this.authService.isAuthenticated() &&
    this.authService.userId() === expectedUid &&
    !this.authService.signingOut() &&
    this.authService.sessionGeneration() === this.verifiedCustomerGeneration()
  );

}

private resetEntitlementSynchronization(): void {

  ++this.entitlementRequestVersion;

  this.verifiedCustomerUid.set(null);
  this.verifiedCustomerGeneration.set(null);

  this.entitlementSyncResult.set(null);

  this.paymentEntitlementSyncService.reset();

}




  // ==========================================
  // RETRY PAYMENT VERIFICATION
  // ==========================================

  retryVerification(): void {

    if (
      this.isBusy() ||
      !this.canRetry()
    ) {
      return;
    }

    void this.verify();

  }


  // ==========================================
  // AUTHENTICATION REDIRECTION
  // ==========================================

  signIn(): void {

    const returnUrl =
      this.router.serializeUrl(
        this.router.createUrlTree(
          ['/payment/callback'],
          {
            queryParams: {
              reference: this.reference()
            }
          }
        )
      );

    void this.router.navigate(
      ['/login'],
      {
        queryParams: {
          returnUrl
        }
      }
    );

  }


  // ==========================================
  // ERROR HANDLING
  // ==========================================

  private handleVerificationError(
    error: unknown
  ): void {

    if (
      error instanceof PaymentVerificationError
    ) {

      this.errorMessage.set(error.message);

      if (
        error.code === 'AUTHENTICATION_REQUIRED'
      ) {

        this.state.set(
          'authentication_required'
        );

        return;

      }

      if (
        error.code === 'INVALID_PAYMENT_REFERENCE'
      ) {

        this.state.set('invalid_reference');

        return;

      }

      if (
        error.status >= 500 ||
        error.code === 'NETWORK_ERROR'
      ) {

        this.state.set('unavailable');

      } else {

        this.state.set('error');

      }

      this.startRetryCooldown(
        error.status === 429 ? 60 : 10
      );

      return;

    }

    this.errorMessage.set(
      'An unexpected error occurred during payment verification.'
    );

    this.state.set('error');

    this.startRetryCooldown(10);

  }


  // ==========================================
  // RETRY COOLDOWN
  // ==========================================

  private startRetryCooldown(
    seconds: number
  ): void {

    this.clearRetryTimer();

    this.retryCountdown.set(seconds);

    this.retryTimer = setInterval(() => {

      this.retryCountdown.update(
        value => Math.max(0, value - 1)
      );

      if (this.retryCountdown() === 0) {
        this.clearRetryTimer();
      }

    }, 1000);

  }


  private clearRetryTimer(): void {

    if (this.retryTimer !== undefined) {

      clearInterval(this.retryTimer);

      this.retryTimer = undefined;

    }

  }


  private isCurrentRequest(
    generation: number
  ): boolean {

    return (
      !this.destroyed &&
      generation === this.requestGeneration
    );

  }

}
