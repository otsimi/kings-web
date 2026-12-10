import {

  Component,

  inject,

  signal

} from '@angular/core';

import {

  PaymentSandboxService

} from '../../../core/services/payment-sandbox.service';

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

  imports: [],

  templateUrl:
    './payment-sandbox.component.html',

  styleUrl:
    './payment-sandbox.component.scss'

})
export class PaymentSandbox {

  private readonly paymentService =
    inject(PaymentSandboxService);


  readonly enabled =

    !environment.production &&

    environment.payment.sandboxEnabled &&

    environment.payment.mode === 'test';


  readonly price =
    environment.payment.vipPrice;

  readonly duration =
    environment.payment.durationHours;


  readonly selectedMethod =
    signal<SandboxPaymentMethod>('card');


  readonly loading =
    signal(false);


  readonly error =
    signal<string | null>(null);


  readonly payment =
    signal<SandboxPaymentResult | null>(null);


  // ===========================================
  // SELECT PAYMENT METHOD
  // ===========================================

  selectPaymentMethod(

    method: SandboxPaymentMethod

  ): void {

    if (this.loading()) {
      return;
    }

    this.selectedMethod.set(method);

    this.payment.set(null);

    this.error.set(null);

  }


  // ===========================================
  // INITIALIZE PAYMENT
  // ===========================================

  async initializePayment(): Promise<void> {

    if (
      !this.enabled ||
      this.loading() ||
      this.payment()
    ) {
      return;
    }

    this.loading.set(true);

    this.error.set(null);

    this.payment.set(null);

    try {

      const result =

        await this.paymentService
          .initializeTestPayment(
            this.selectedMethod()
          );

      this.payment.set(result);

    } catch (error) {

      this.error.set(

        error instanceof Error

          ? error.message

          : 'Unable to initialize payment.'

      );

    } finally {

      this.loading.set(false);

    }

  }


  // ===========================================
  // OPEN PAYSTACK CHECKOUT
  // ===========================================

  openCheckout(): void {

    const payment = this.payment();

    if (!this.enabled || !payment) {
      return;
    }

    try {

      this.paymentService.openCheckout(

        payment.authorizationUrl

      );

    } catch {

      this.error.set(
        'Unable to open payment checkout.'
      );

    }

  }


  // ===========================================
  // RESET SANDBOX
  // ===========================================

  reset(): void {

    if (this.loading()) {
      return;
    }

    this.payment.set(null);

    this.error.set(null);

  }

}
