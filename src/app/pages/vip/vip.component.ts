import { CommonModule } from '@angular/common';

import {
  Component,
  computed,
  inject,
  effect,
  untracked
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  AuthService
} from '../../core/services/auth.service';

import {
  VipEntitlementService
} from '../../core/services/vip-entitlement.service';

import {
  PaymentSandboxService
} from '../../core/services/payment-sandbox.service';

import {
  PredictionService
} from '../../core/services/prediction.service';

import {
  PredictionCard
} from '../../shared/components/prediction-card/prediction-card.component';

import {
  environment
} from '../../../environments/environment';


@Component({
  selector: 'app-vip',

  standalone: true,

  imports: [
    CommonModule,
    RouterLink,
    PredictionCard
  ],

  templateUrl: './vip.component.html',

  styleUrl: './vip.component.scss'
})
export class VipComponent {

  // ==========================================
  // SERVICES
  // ==========================================

  private readonly authService =
    inject(AuthService);

  private readonly vipEntitlementService =
    inject(VipEntitlementService);

  private readonly paymentService =
    inject(PaymentSandboxService);

  private readonly predictionService =
    inject(PredictionService);


  // ==========================================
  // PAYMENT CONFIGURATION
  // ==========================================

  readonly price =
    environment.payment.vipPrice;

  readonly currency =
    environment.payment.currency;

  readonly durationHours =
    environment.payment.durationHours;

  readonly sandboxEnabled =
    this.paymentService.sandboxEnabled;


  // ==========================================
  // PURCHASE AVAILABILITY
  // ==========================================

  readonly vipPurchasesEnabled =
    this.paymentService.vipPurchasesEnabled;

  readonly purchasesAvailable =
    this.paymentService.canInitializePayment;

  readonly purchaseAvailabilityMessage =
    this.paymentService.purchaseAvailabilityMessage;


  // ==========================================
  // AUTHENTICATION STATE
  // ==========================================

  readonly authInitialized =
    this.authService.initialized;

  readonly isAuthenticated =
    this.authService.isAuthenticated;


  // ==========================================
  // ENTITLEMENT STATE
  // ==========================================

  readonly entitlement =
    this.vipEntitlementService.entitlement;

  readonly entitlementLoading =
    this.vipEntitlementService.loading;

  readonly entitlementError =
    this.vipEntitlementService.error;

  readonly remainingTime =
    this.vipEntitlementService.formattedRemainingTime;

  readonly remainingSeconds =
    this.vipEntitlementService.remainingSeconds;

  readonly expiresAt =
    this.vipEntitlementService.expiresAt;

  readonly isExpired =
    this.vipEntitlementService.isExpired;


  // ==========================================
  // COMPUTED UI STATE
  // ==========================================

  readonly isLoading = computed(() =>

    !this.authInitialized() ||

    (
      this.isAuthenticated() &&
      this.entitlementLoading()
    )

  );


  readonly hasVipAccess = computed(() =>

    this.authInitialized() &&

    this.isAuthenticated() &&

    !this.entitlementLoading() &&

    !this.entitlementError() &&

    this.vipEntitlementService.hasVipAccess()

  );


  readonly hasEntitlementError = computed(() =>

    this.isAuthenticated() &&

    !this.isLoading() &&

    (
      !!this.entitlementError() ||
      !this.entitlement()
    )

  );


  // ==========================================
  // PURCHASE ELIGIBILITY
  // ==========================================

  readonly canPurchase = computed(() =>

    this.purchasesAvailable() &&

    this.authInitialized() &&

    this.isAuthenticated() &&

    !this.isLoading() &&

    !this.hasEntitlementError() &&

    !this.hasVipAccess()

  );


  readonly progressPercentage = computed(() => {

    const totalSeconds =
      this.durationHours * 3600;

    if (totalSeconds <= 0) {
      return 0;
    }

    return Math.min(
      100,
      Math.max(
        0,
        (this.remainingSeconds() / totalSeconds) * 100
      )
    );

  });


  readonly purchaseButtonText = computed(() =>

    this.isExpired()

      ? 'Renew VIP Access'

      : 'Purchase VIP Access'

  );


  // ==========================================
  // VIP PREDICTIONS
  // ==========================================

  readonly vipPredictions = computed(() => {

    if (!this.hasVipAccess()) {
      return [];
    }

    return this.predictionService
      .currentPredictions()
      .filter(prediction => prediction.category === '4');

  });


  // ==========================================
  // INITIALIZATION
  // ==========================================

  constructor() {

    effect((onCleanup) => {

      const hasAccess =
        this.hasVipAccess();

      const uid =
        this.authService.userId();

      if (!hasAccess || !uid) {
        return;
      }

      untracked(() => {

        this.predictionService.startListening('4');

      });

      onCleanup(() => {

        untracked(() => {

          this.predictionService.stopListening();

        });

      });

    }, {
      allowSignalWrites: true
    });

  }


  // ==========================================
  // ENTITLEMENT RETRY
  // ==========================================

  async retryEntitlement(): Promise<void> {

    if (

      !this.isAuthenticated() ||

      this.isLoading()

    ) {
      return;
    }

    await this.vipEntitlementService.refresh();

  }


  // ==========================================
  // REFRESH VIP PREDICTIONS
  // ==========================================

  refreshPredictions(): void {

    if (!this.hasVipAccess()) {
      return;
    }

    this.predictionService.retry();

  }

}
