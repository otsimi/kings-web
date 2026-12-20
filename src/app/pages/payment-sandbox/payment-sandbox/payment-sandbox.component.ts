import {
  Component,
  computed,
  inject,
  signal,
  DestroyRef
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  PaymentSandboxService
} from '../../../core/services/payment-sandbox.service';

import {
  AuthService
} from '../../../core/services/auth.service';

import {
  VipEntitlementService
} from '../../../core/services/vip-entitlement.service';

import type {
  SandboxPaymentMethod,
  SandboxPaymentResult
} from '../../../core/services/models/payment-sandbox.model';

import {
  environment
} from '../../../../environments/environment';


@Component({
  selector: 'app-payment-sandbox',

  standalone: true,

  imports: [RouterLink],

  templateUrl: './payment-sandbox.component.html',

  styleUrl: './payment-sandbox.component.scss'
})
export class PaymentSandbox {

  // ==========================================
  // SERVICES
  // ==========================================

  private readonly paymentService =
    inject(PaymentSandboxService);

  private readonly auth =
    inject(AuthService);

  private readonly vip =
    inject(VipEntitlementService);


  // ==========================================
  // COMPONENT LIFECYCLE
  // ==========================================

  private destroyed = false;


  // ==========================================
  // PAYMENT SESSION
  // ==========================================

  private readonly paymentUid =
    signal<string | null>(null);

  private readonly paymentGeneration =
    signal<number | null>(null);

  private readonly initializedPayment =
    signal<SandboxPaymentResult | null>(null);


  // ==========================================
  // PAYMENT CONFIGURATION
  // ==========================================

  readonly enabled =
    this.paymentService.paymentsConfigured;

  readonly sandboxEnabled =
    this.paymentService.sandboxEnabled;

  readonly price =
    environment.payment.vipPrice;

  readonly duration =
    environment.payment.durationHours;


  // ==========================================
  // PURCHASE AVAILABILITY
  // ==========================================

  readonly purchasesAvailable =
    this.paymentService.canInitializePayment;

  readonly purchaseAvailabilityMessage =
    this.paymentService.purchaseAvailabilityMessage;


  // ==========================================
  // PAYMENT STATE
  // ==========================================

  readonly selectedMethod =
    signal<SandboxPaymentMethod>('card');

  readonly loading =
    signal(false);

  readonly redirecting =
    signal(false);

  readonly error =
    signal<string | null>(null);


  // ==========================================
  // AUTHENTICATION
  // ==========================================

  readonly authenticated =
    this.auth.isAuthenticated;

  readonly emailVerified =
    this.auth.emailVerified;


  // ==========================================
  // CURRENT SESSION PAYMENT
  // ==========================================

  readonly payment = computed(() =>

    this.authenticated() &&

    this.auth.userId() === this.paymentUid() &&

    this.auth.sessionGeneration() ===
      this.paymentGeneration()

      ? this.initializedPayment()

      : null

  );


  // ==========================================
  // ENTITLEMENT STATE
  // ==========================================

  readonly checking = computed(() =>

    !this.auth.initialized() ||

    (
      this.authenticated() &&
      this.vip.loading()
    )

  );


  readonly active = computed(() =>

    this.authenticated() &&

    this.vip.hasVipAccess()

  );


  readonly accessError = computed(() =>

    this.authenticated() &&

    !this.checking() &&

    (
      !!this.vip.error() ||
      !this.vip.entitlement()
    )

  );


  // ==========================================
  // CUSTOMER ELIGIBILITY
  // ==========================================

  readonly customerEligible = computed(() =>

    this.enabled &&

    this.auth.initialized() &&

    this.authenticated() &&

    !this.auth.signingOut() &&

    !!this.auth.userId() &&

    this.emailVerified() &&

    !this.checking() &&

    !this.active() &&

    !this.accessError()

  );


  // ==========================================
  // NEW PAYMENT ELIGIBILITY
  // ==========================================

  readonly eligible = computed(() =>

    this.customerEligible() &&

    this.purchasesAvailable()

  );


  // ==========================================
  // EXISTING CHECKOUT ELIGIBILITY
  // ==========================================

  readonly canContinueCheckout = computed(() =>

    this.customerEligible() &&

    !!this.payment()

  );


  readonly busy = computed(() =>

    this.loading() ||

    this.redirecting()

  );


  // ==========================================
  // INITIALIZATION
  // ==========================================

  constructor() {

    inject(DestroyRef).onDestroy(() => {

      this.destroyed = true;

    });

  }


  // ==========================================
  // RETRY ENTITLEMENT
  // ==========================================

  async retryAccess(): Promise<void> {

    if (

      this.authenticated() &&

      !this.checking() &&

      !this.busy()

    ) {

      await this.vip.refresh();

    }

  }


  // ==========================================
  // SELECT PAYMENT METHOD
  // ==========================================

  selectPaymentMethod(
    method: SandboxPaymentMethod
  ): void {

    if (

      !this.eligible() ||

      this.busy() ||

      this.payment()

    ) {
      return;
    }

    if (method !== 'card' && method !== 'mpesa') {
      return;
    }

    this.selectedMethod.set(method);

    this.error.set(null);

  }


  // ==========================================
  // INITIALIZE PAYMENT
  // ==========================================

  async initializePayment(): Promise<void> {

    if (

      !this.eligible() ||

      this.busy() ||

      this.payment()

    ) {
      return;
    }

    const uid =
      this.auth.userId();

    const generation =
      this.auth.sessionGeneration();

    if (!uid) {
      return;
    }

    this.loading.set(true);

    this.error.set(null);

    this.initializedPayment.set(null);

    this.paymentUid.set(uid);

    this.paymentGeneration.set(generation);

    try {

      const result =
        await this.paymentService.initializePayment(
          this.selectedMethod()
        );

      if (!this.isCurrentSession(uid, generation)) {
        return;
      }

      this.initializedPayment.set(result);

    } catch (error) {

      if (this.isCurrentSession(uid, generation)) {

        this.error.set(

          error instanceof Error

            ? error.message

            : 'Unable to initialize payment.'

        );

      }

    } finally {

      if (!this.destroyed) {

        this.loading.set(false);

      }

    }

  }


  // ==========================================
  // VALIDATE COMPONENT PAYMENT SESSION
  // ==========================================

  private isCurrentSession(
    uid: string,
    generation: number
  ): boolean {

    return (

      !this.destroyed &&

      this.authenticated() &&

      !this.auth.signingOut() &&

      this.auth.userId() === uid &&

      this.auth.sessionGeneration() === generation

    );

  }


  // ==========================================
  // OPEN EXISTING CHECKOUT
  // ==========================================

  openCheckout(): void {

    const payment =
      this.payment();

    if (

      !this.canContinueCheckout() ||

      !payment ||

      this.busy()

    ) {
      return;
    }

    this.redirecting.set(true);

    this.error.set(null);

    try {

      this.paymentService.openCheckout(
        payment.authorizationUrl
      );

    } catch {

      this.redirecting.set(false);

      this.error.set(

        'Unable to open payment checkout. Please try continuing again.'

      );

    }

  }

}
