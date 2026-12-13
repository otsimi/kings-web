import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal
} from '@angular/core';

import {
  Router,
  RouterLink,
  NavigationEnd
} from '@angular/router';

import {
  LucideAngularModule,
  House,
  List,
  History,
  Crown,
  Mail,
  UserCircle,
  LogIn
} from 'lucide-angular';

import { filter } from 'rxjs';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
  MOBILE_NAVIGATION,
  NavigationItem
} from '../../../core/services/constants/navigation';

import { AuthService } from
  '../../../core/services/auth.service';

import { VipEntitlementService } from
  '../../../core/services/vip-entitlement.service';


@Component({
  selector: 'app-mobile-navigation',

  standalone: true,

  imports: [
    RouterLink,
    LucideAngularModule
  ],

  templateUrl: './mobile-navigation.component.html',

  styleUrl: './mobile-navigation.component.scss'
})
export class MobileNavigation {

  // =============================================
  // DEPENDENCIES
  // =============================================

  private readonly router =
    inject(Router);

  private readonly destroyRef =
    inject(DestroyRef);

  private readonly authService =
    inject(AuthService);

  private readonly vipEntitlementService =
    inject(VipEntitlementService);


  // =============================================
  // NAVIGATION STATE
  // =============================================

  readonly navigation =
    MOBILE_NAVIGATION;

  readonly currentUrl =
    signal(this.router.url);


  // =============================================
  // NAVIGATION ICONS
  // =============================================

  readonly icons = {

    house: House,
    list: List,
    history: History,
    crown: Crown,
    mail: Mail

  };


  // =============================================
  // AUTHENTICATION STATE
  // =============================================

  readonly authInitialized =
    this.authService.initialized;

  readonly isAuthenticated =
    this.authService.isAuthenticated;


  // =============================================
  // VIP MEMBERSHIP STATE
  // =============================================

  readonly hasVipAccess =
    this.vipEntitlementService.hasVipAccess;

  readonly isVipExpired =
    this.vipEntitlementService.isExpired;


  // =============================================
  // DYNAMIC VIP LABEL
  // =============================================

  readonly vipLabel = computed(() => {

    if (this.hasVipAccess()) {
      return 'VIP Active';
    }

    if (this.isVipExpired()) {
      return 'Renew VIP';
    }

    return 'VIP';

  });


  // =============================================
  // DYNAMIC ACCOUNT NAVIGATION
  // =============================================

  readonly accountRoute = computed(() =>

    this.isAuthenticated()
      ? '/account'
      : '/login'

  );


  readonly accountLabel = computed(() => {

    if (!this.authInitialized()) {
      return 'Account';
    }

    return this.isAuthenticated()
      ? 'Account'
      : 'Sign In';

  });


  // =============================================
  // INITIALIZATION
  // =============================================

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

        this.currentUrl.set(
          event.urlAfterRedirects
        );

      });

  }


  // =============================================
  // VIP NAVIGATION VALIDATION
  // =============================================

  isVipItem(route: string): boolean {

    return (

      route === '/vip' ||

      route === '/predictions/vip' ||

      route === '/predictions/4'

    );

  }


  // =============================================
  // RESOLVE NAVIGATION ROUTE
  // =============================================

  getNavigationRoute(route: string): string {

    if (this.isVipItem(route)) {
      return '/vip';
    }

    if (route === '/contact') {
      return this.accountRoute();
    }

    return route;

  }


  // =============================================
  // RESOLVE NAVIGATION LABEL
  // =============================================

  getNavigationLabel(
    route: string,
    label: string
  ): string {

    if (this.isVipItem(route)) {
      return this.vipLabel();
    }

    if (route === '/contact') {
      return this.accountLabel();
    }

    return label;

  }


  // =============================================
  // DEFAULT ICON LOOKUP
  // =============================================

  getIcon(name: string) {

    return this.icons[
      name as keyof typeof this.icons
    ] ?? House;

  }


  // =============================================
  // DYNAMIC NAVIGATION ICON
  // =============================================

  getNavigationIcon(item: NavigationItem) {

    if (item.route === '/contact') {

      return (

        !this.authInitialized() ||
        this.isAuthenticated()

      ) ? UserCircle : LogIn;

    }

    if (this.isVipItem(item.route)) {
      return Crown;
    }

    return this.getIcon(item.icon);

  }


  // =============================================
  // ACTIVE ROUTE DETECTION
  // =============================================

  isActive(item: NavigationItem): boolean {

    const url = this.currentUrl()
      .split(/[?#]/)[0];

    const route =
      this.getNavigationRoute(item.route);


    // Home requires an exact match.

    if (route === '/') {

      return url === '/';

    }


    // Highlight Tips for generic prediction pages.

    if (route === '/predictions/free') {

      return (

        url.startsWith('/predictions/') &&

        !this.isVipItem(url)

      );

    }


    // Match the resolved navigation route.

    return (

      url === route ||

      url.startsWith(`${route}/`)

    );

  }

}
