import { CommonModule } from '@angular/common';

import {
  Component,
  computed,
  inject
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  AuthService
} from '../../core/services/auth.service';

import {
  VipEntitlementService
} from '../../core/services/vip-entitlement.service';

import {
  environment
} from '../../../environments/environment';

import { effect, untracked } from '@angular/core';

import {
  PredictionService
} from '../../core/services/prediction.service';

import {
  PredictionCard
} from '../../shared/components/prediction-card/prediction-card.component';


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
    environment.payment.sandboxEnabled;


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


  readonly canPurchase = computed(() =>

    this.sandboxEnabled &&

    this.authInitialized() &&

    this.isAuthenticated() &&

    !this.isLoading() &&

    !this.hasEntitlementError() &&

    !this.hasVipAccess()

  );


  readonly progressPercentage = computed(() => {

    const totalSeconds =
      this.durationHours * 3600;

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
  private readonly predictionService =
  inject(PredictionService);

  readonly vipPredictions = computed(() => {

    if (!this.hasVipAccess()) {
      return [];
    }
  
    return this.predictionService
      .currentPredictions()
      .filter(prediction => prediction.category === '4');
  
  });

  constructor() {

    effect((onCleanup) => {
  
      const hasAccess = this.hasVipAccess();
  
      const uid = this.authService.userId();
  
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

  refreshPredictions(): void {

    if (!this.hasVipAccess()) {
      return;
    }
  
    this.predictionService.retry();
  
  }

}
