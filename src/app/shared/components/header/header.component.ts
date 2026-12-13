import {
  Component,
  DestroyRef,
  HostListener,
  inject,
  signal,
  computed
} from '@angular/core';

import {
  Router,
  RouterLink,
  RouterLinkActive,
  NavigationEnd
} from '@angular/router';

import {
  LucideAngularModule,
  Crown,
  House,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Gift,
  Target,
  CircleDot,
  History,
  Mail,
  List,
  Shield,
  FileText,
  LogIn,
LogOut,
UserCircle
} from 'lucide-angular';

import { filter } from 'rxjs';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
  PREDICTION_NAVIGATION,
  INFORMATION_NAVIGATION
} from '../../../core/services/constants/navigation';

import { AuthService } from
  '../../../core/services/auth.service';

  import { VipEntitlementService } from
  '../../../core/services/vip-entitlement.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    LucideAngularModule
  ],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class Header {

  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly LogIn = LogIn;
readonly LogOut = LogOut;
readonly UserCircle = UserCircle;

  readonly Crown = Crown;
  readonly House = House;
  readonly Menu = Menu;
  readonly X = X;
  readonly ChevronDown = ChevronDown;
  readonly ChevronRight = ChevronRight;
  readonly History = History;
  readonly Mail = Mail;
  readonly List = List;

  readonly icons = {
    gift: Gift,
    target: Target,
    'circle-dot': CircleDot,
    crown: Crown,
    shield: Shield,
    'file-text': FileText,
    mail: Mail
  };

  readonly predictionNavigation = PREDICTION_NAVIGATION;
  readonly informationNavigation = INFORMATION_NAVIGATION;

  readonly mobileMenuOpen = signal(false);
  readonly predictionsDropdownOpen = signal(false);

  readonly currentUrl = signal(this.router.url);

  constructor() {

    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(event => {

        this.currentUrl.set(event.urlAfterRedirects);

        this.closeMenus();

      });
  }

  toggleMobileMenu(): void {

    this.mobileMenuOpen.update(value => !value);

    this.predictionsDropdownOpen.set(false);
  }

  togglePredictionsDropdown(): void {

    this.predictionsDropdownOpen.update(
      value => !value
    );
  }

  closeMenus(): void {

    this.mobileMenuOpen.set(false);
    this.predictionsDropdownOpen.set(false);
  }

  isPredictionsActive(): boolean {

    const url = this.currentUrl().split(/[?#]/)[0];
  
    return (
      url.startsWith('/predictions/') ||
      url === '/vip'
    );
  
  }

  getIcon(name: string) {

    return this.icons[
      name as keyof typeof this.icons
    ] ?? this.List;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {

    this.closeMenus();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {

    const target = event.target;

    if (
      target instanceof Element &&
      !target.closest('app-header')
    ) {
      this.closeMenus();
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {

    if (window.innerWidth >= 1024) {

      this.mobileMenuOpen.set(false);

    } else {

      this.predictionsDropdownOpen.set(false);
    }
  }

  private readonly authService = inject(AuthService);

  private readonly vipEntitlementService =
  inject(VipEntitlementService);

readonly hasVipAccess =
  this.vipEntitlementService.hasVipAccess;

readonly isVipExpired =
  this.vipEntitlementService.isExpired;

readonly entitlementLoading =
  this.vipEntitlementService.loading;

readonly vipButtonText = computed(() => {

  if (!this.authInitialized()) {
    return 'VIP Tips';
  }

  if (!this.isAuthenticated()) {
    return 'Get VIP';
  }

  if (this.hasVipAccess()) {
    return 'VIP Active';
  }

  if (this.isVipExpired()) {
    return 'Renew VIP';
  }

  return 'VIP Tips';

});

readonly authInitialized =
  this.authService.initialized;

readonly isAuthenticated =
  this.authService.isAuthenticated;

readonly user =
  this.authService.user;

readonly displayName =
  this.authService.displayName;


async logout(): Promise<void> {

  try {

    await this.authService.logout();

    await this.router.navigate(['/']);

  } catch (error) {

    console.error('Logout failed:', error);

  }

}

}
