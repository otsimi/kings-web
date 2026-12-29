import {
  Component,
  inject,
  signal,
  computed,
  effect,
  OnDestroy
} from '@angular/core';

import {
  Router,
  RouterLink
} from '@angular/router';

import {
  ReactiveFormsModule,
  FormBuilder,
  Validators
} from '@angular/forms';

import {
  LucideAngularModule,
  UserCircle,
  User,
  Crown,
  Mail,
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
  LogOut,
  Receipt,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  LoaderCircle,
  ChevronRight,
  Save
} from 'lucide-angular';

import { AuthService } from
  '../../core/services/auth.service';

import { UserProfileService } from
  '../../core/services/user-profile.service';

  import { CommonModule } from '@angular/common';

import { VipEntitlementService } from
  '../../core/services/vip-entitlement.service';

import { environment } from
  '../../../environments/environment';

  import { isPaymentInitializationEnabled } from
  '../../core/services/constants/payment-environment.config';


@Component({

  selector: 'app-account',

  standalone: true,

  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    LucideAngularModule

  ],

  templateUrl: './account.component.html',

  styleUrl: './account.component.scss'

})
export class Account implements OnDestroy {

  private readonly authService =
    inject(AuthService);

  private readonly profileService =
    inject(UserProfileService);

  private readonly router =
    inject(Router);

  private readonly fb =
    inject(FormBuilder);
    private readonly vipEntitlementService =
  inject(VipEntitlementService);


  // =============================================
  // ICONS
  // =============================================

  readonly UserCircle = UserCircle;
  readonly User = User;
  readonly Crown = Crown;
  readonly Mail = Mail;
  readonly ShieldCheck = ShieldCheck;
  readonly ShieldAlert = ShieldAlert;
  readonly LockKeyhole = LockKeyhole;
  readonly LogOut = LogOut;
  readonly Receipt = Receipt;
  readonly RefreshCw = RefreshCw;
  readonly CheckCircle = CheckCircle;
  readonly AlertCircle = AlertCircle;
  readonly LoaderCircle = LoaderCircle;
  readonly ChevronRight = ChevronRight;
  readonly Save = Save;


  // =============================================
  // AUTHENTICATION STATE
  // =============================================

  readonly user = this.authService.user;

  readonly email = this.authService.email;

  readonly displayName =
    this.authService.displayName;

  readonly photoURL =
    this.authService.photoURL;

  readonly emailVerified =
    this.authService.emailVerified;


  // =============================================
  // PROFILE STATE
  // =============================================

  readonly profile =
    this.profileService.profile;

  readonly profileLoading =
    this.profileService.loading;

  readonly profileError =
    this.profileService.error;


  readonly busy = signal(false);

  readonly successMessage =
    signal<string | null>(null);

  readonly errorMessage =
    signal<string | null>(null);

  readonly photoFailed = signal(false);


  // =============================================
  // COMPUTED VALUES
  // =============================================

  readonly initials = computed(() => {

    const name = this.displayName().trim();

    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part.charAt(0))
      .join('')
      .toUpperCase() || 'U';

  });


  readonly firstName = computed(() =>

    this.displayName().split(' ')[0]

  );


  readonly hasPasswordProvider = computed(() =>

    this.user()?.providerData.some(
      provider => provider.providerId === 'password'
    ) ?? false

  );



// =============================================
// VIP MEMBERSHIP CONFIGURATION
// =============================================

readonly price =
  environment.payment.vipPrice;

readonly duration =
  environment.payment.durationHours;

readonly checkoutEnabled =
  isPaymentInitializationEnabled();


// =============================================
// AUTHENTICATION INITIALIZATION
// =============================================

readonly authInitialized =
this.authService.initialized;


// =============================================
// VIP ENTITLEMENT STATE
// =============================================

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


// =============================================
// VIP COMPUTED STATE
// =============================================

readonly hasVipAccess = computed(() =>

this.authInitialized() &&

this.authService.isAuthenticated() &&

!this.entitlementLoading() &&

!this.entitlementError() &&

this.vipEntitlementService.hasVipAccess()

);


readonly progressPercentage = computed(() => {

const totalSeconds =
  this.duration * 3600;

return Math.min(

  100,

  Math.max(

    0,

    (this.remainingSeconds() / totalSeconds) * 100

  )

);

});



  // =============================================
  // PROFILE FORM
  // =============================================

  readonly profileForm = this.fb.nonNullable.group({

    displayName: [

      '',

      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(100),
        Validators.pattern(/\S/)
      ]

    ]

  });


  private activeUid: string | null = null;


  // =============================================
  // INITIALIZATION
  // =============================================

  constructor() {

    effect(() => {

      const user = this.user();

      if (!user) {

        if (!this.authService.initialized()) {
          return;
        }

        this.activeUid = null;

        this.profileService.stopListening();

        void this.router.navigate(['/login']);

        return;

      }

      if (this.activeUid === user.uid) {
        return;
      }

      this.activeUid = user.uid;

      this.photoFailed.set(false);

      this.profileForm.reset({

        displayName: user.displayName || ''

      });

      void this.profileService.startListening(user);

    }, {
      allowSignalWrites: true
    });

  }


  // =============================================
  // SAVE PROFILE
  // =============================================

  async saveProfile(): Promise<void> {

    const name =
      this.profileForm.getRawValue()
        .displayName.trim();

    if (
      this.profileForm.invalid ||
      name.length < 2
    ) {

      this.profileForm.markAllAsTouched();

      return;

    }

    await this.performAction(async () => {

      await this.authService.updateDisplayName(
        name
      );

      const user = this.user();

      if (!user) {
        throw new Error('Session unavailable.');
      }

      try {

        await this.profileService.syncProfile(user);

      } catch {

        throw new Error(
          'Name updated, but profile synchronization failed. Please retry.'
        );

      }

      this.profileForm.markAsPristine();

      this.successMessage.set(
        'Your profile has been updated.'
      );

    });

  }


  // =============================================
  // EMAIL VERIFICATION
  // =============================================

  async resendVerification(): Promise<void> {

    await this.performAction(async () => {

      await this.authService.resendVerification();

      this.successMessage.set(
        'Verification email sent. Check your inbox.'
      );

    });

  }


  async refreshVerification(): Promise<void> {

    await this.performAction(async () => {

      await this.authService.refreshUser();

      this.successMessage.set(

        this.emailVerified()

          ? 'Your email address is verified.'

          : 'Email verification is still pending.'

      );

    });

  }


  // =============================================
  // PASSWORD RESET
  // =============================================

  async resetPassword(): Promise<void> {

    await this.performAction(async () => {

      if (!this.email()) {
        throw new Error('Email address unavailable.');
      }

      await this.authService.resetPassword(
        this.email()
      );

      this.successMessage.set(
        'Password reset instructions have been sent.'
      );

    });

  }

  // =============================================
// RETRY VIP ENTITLEMENT
// =============================================

async retryEntitlement(): Promise<void> {

  if (
    !this.authService.isAuthenticated() ||
    this.entitlementLoading()
  ) {
    return;
  }

  await this.vipEntitlementService.refresh();

}


  // =============================================
  // RETRY PROFILE
  // =============================================

  async retryProfile(): Promise<void> {

    const user = this.user();

    if (user) {

      await this.profileService.startListening(user);

    }

  }


  // =============================================
  // SIGN OUT
  // =============================================

  async logout(): Promise<void> {

    await this.performAction(async () => {

      await this.authService.logout();

      this.profileService.stopListening();

      await this.router.navigate(['/']);

    });

  }


  // =============================================
  // SHARED ACTION HANDLER
  // =============================================

  private async performAction(
    action: () => Promise<void>
  ): Promise<void> {

    if (this.busy()) {
      return;
    }

    this.busy.set(true);

    this.successMessage.set(null);

    this.errorMessage.set(null);

    this.authService.clearError();

    try {

      await action();

    } catch (error) {

      this.errorMessage.set(

        this.authService.error() ||

        (
          error instanceof Error

            ? error.message

            : 'Unable to complete the operation.'
        )

      );

    } finally {

      this.busy.set(false);

    }

  }


  // =============================================
  // CLEANUP
  // =============================================

  ngOnDestroy(): void {

    this.profileService.stopListening();

  }

}
