import {
  Component,
  computed,
  inject
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  LucideAngularModule,
  Crown,
  CircleCheck,
  ArrowRight
} from 'lucide-angular';

import {
  AuthService
} from '../../../../core/services/auth.service';

import {
  VipEntitlementService
} from '../../../../core/services/vip-entitlement.service';

import {
  PaymentSandboxService
} from '../../../../core/services/payment-sandbox.service';

import {
  environment
} from '../../../../../environments/environment';


@Component({
  selector: 'app-vip-card',

  standalone: true,

  imports: [
    RouterLink,
    LucideAngularModule
  ],

  templateUrl: './vip-card.component.html',

  styleUrl: './vip-card.component.scss'
})
export class VipCard {

  // ==========================================
  // SERVICES
  // ==========================================

  private readonly authService =
    inject(AuthService);

  private readonly vipEntitlementService =
    inject(VipEntitlementService);

  private readonly paymentService =
    inject(PaymentSandboxService);


  // ==========================================
  // ICONS
  // ==========================================

  readonly Crown = Crown;

  readonly CircleCheck = CircleCheck;

  readonly ArrowRight = ArrowRight;


  // ==========================================
  // PRODUCT CONFIGURATION
  // ==========================================

  readonly price =
    environment.payment.vipPrice;

  readonly currency =
    environment.payment.currency;

  readonly duration =
    environment.payment.durationHours;


  readonly features = [

    'Premium match predictions',

    `${this.duration}-hour access`,

    'One-time payment',

    'No automatic renewal'

  ];


  // ==========================================
  // PURCHASE AVAILABILITY
  // ==========================================

  readonly purchasesAvailable =
    this.paymentService.canInitializePayment;

  readonly purchaseAvailabilityMessage =
    this.paymentService.purchaseAvailabilityMessage;


  // ==========================================
  // AUTHENTICATION
  // ==========================================

  readonly authInitialized =
    this.authService.initialized;

  readonly isAuthenticated =
    this.authService.isAuthenticated;


  // ==========================================
  // VIP ENTITLEMENT
  // ==========================================

  readonly entitlement =
    this.vipEntitlementService.entitlement;

  readonly entitlementLoading =
    this.vipEntitlementService.loading;

  readonly entitlementError =
    this.vipEntitlementService.error;

  readonly hasVipAccess =
    this.vipEntitlementService.hasVipAccess;

  readonly isExpired =
    this.vipEntitlementService.isExpired;

  readonly remainingTime =
    this.vipEntitlementService.formattedRemainingTime;

  readonly remainingSeconds =
    this.vipEntitlementService.remainingSeconds;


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


  readonly statusUnavailable = computed(() =>

    this.authInitialized() &&

    this.isAuthenticated() &&

    !this.isLoading() &&

    (
      !!this.entitlementError() ||
      !this.entitlement()
    )

  );


  readonly progressPercentage = computed(() => {

    const totalSeconds =
      this.duration * 3600;

    if (totalSeconds <= 0) {
      return 0;
    }

    return Math.min(

      100,

      Math.max(

        0,

        this.remainingSeconds() /
          totalSeconds * 100

      )

    );

  });


  // ==========================================
  // BUTTON TEXT
  // ==========================================

  readonly buttonText = computed(() => {

    if (this.isLoading()) {

      return 'View VIP Details';

    }

    if (this.statusUnavailable()) {

      return 'Check VIP Status';

    }

    if (this.hasVipAccess()) {

      return 'View VIP Predictions';

    }

    if (!this.purchasesAvailable()) {

      return 'View VIP Details';

    }

    if (this.isExpired()) {

      return 'Renew VIP Access';

    }

    return 'Unlock VIP Access';

  });

}
