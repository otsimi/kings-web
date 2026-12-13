import { Component, computed, inject, signal, DestroyRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PaymentSandboxService } from '../../../core/services/payment-sandbox.service';
import { AuthService } from '../../../core/services/auth.service';
import { VipEntitlementService } from '../../../core/services/vip-entitlement.service';
import type { SandboxPaymentMethod, SandboxPaymentResult } from '../../../core/services/models/payment-sandbox.model';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-payment-sandbox',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './payment-sandbox.component.html',
  styleUrl: './payment-sandbox.component.scss'
})
export class PaymentSandbox {
  private readonly paymentService = inject(PaymentSandboxService);
  private readonly auth = inject(AuthService);
  private readonly vip = inject(VipEntitlementService);
  private destroyed = false;
  private readonly paymentUid = signal<string | null>(null);
  readonly enabled = !environment.production && environment.payment.sandboxEnabled && environment.payment.mode === 'test';
  readonly price = environment.payment.vipPrice;
  readonly duration = environment.payment.durationHours;
  readonly selectedMethod = signal<SandboxPaymentMethod>('card');
  readonly loading = signal(false);
  readonly redirecting = signal(false);
  readonly error = signal<string | null>(null);
  private readonly initializedPayment = signal<SandboxPaymentResult | null>(null);
  readonly payment = computed(() => this.auth.isAuthenticated() && this.auth.userId() === this.paymentUid() ? this.initializedPayment() : null);
  readonly authenticated = this.auth.isAuthenticated;
  readonly emailVerified = this.auth.emailVerified;
  readonly checking = computed(() => !this.auth.initialized() || (this.authenticated() && this.vip.loading()));
  readonly active = computed(() => this.authenticated() && this.vip.hasVipAccess());
  readonly accessError = computed(() => this.authenticated() && !this.checking() && (!!this.vip.error() || !this.vip.entitlement()));
  readonly eligible = computed(() => this.enabled && this.authenticated() && !!this.auth.userId() && this.emailVerified() && !this.checking() && !this.active() && !this.accessError());
  readonly busy = computed(() => this.loading() || this.redirecting());

  constructor() {
    inject(DestroyRef).onDestroy(() => { this.destroyed = true; });
  }

  async retryAccess(): Promise<void> {
    if (this.authenticated() && !this.checking() && !this.busy()) await this.vip.refresh();
  }

  selectPaymentMethod(method: SandboxPaymentMethod): void {
    if (!this.eligible() || this.busy() || this.payment()) return;
    this.selectedMethod.set(method);
    this.error.set(null);
  }

  async initializePayment(): Promise<void> {
    if (!this.eligible() || this.busy() || this.payment()) return;
    const uid = this.auth.userId();
    this.loading.set(true);
    this.error.set(null);
    this.initializedPayment.set(null);
    this.paymentUid.set(uid);
    try {
      const result = await this.paymentService.initializeTestPayment(this.selectedMethod());
      if (this.destroyed || !this.authenticated() || this.auth.userId() !== uid) return;
      this.initializedPayment.set(result);
    } catch (error) {
      if (!this.destroyed && this.auth.userId() === uid) {
        this.error.set(error instanceof Error ? error.message : 'Unable to initialize payment.');
      }
    } finally {
      if (!this.destroyed) this.loading.set(false);
    }
  }

  openCheckout(): void {
    const payment = this.payment();
    if (!this.eligible() || !payment || this.busy()) return;
    this.redirecting.set(true);
    this.error.set(null);
    try {
      this.paymentService.openCheckout(payment.authorizationUrl);
    } catch {
      this.redirecting.set(false);
      this.error.set('Unable to open payment checkout. Please try continuing again.');
    }
  }
}
