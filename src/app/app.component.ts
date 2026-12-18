import {
  Component,
  computed,
  effect,
  inject,
  signal,
  DestroyRef
} from '@angular/core';

import {
  Router,
  RouterOutlet,
  NavigationEnd,
  PRIMARY_OUTLET
} from '@angular/router';

import { filter } from 'rxjs';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import { Header } from
  './shared/components/header/header.component';

import { Footer } from
  './shared/components/footer/footer.component';

import { MobileNavigation } from
  './shared/components/mobile-navigation/mobile-navigation.component';

import { MaintenanceComponent } from
  './shared/components/maintenance/maintenance.component';

import { VipEntitlementService } from
  './core/services/vip-entitlement.service';

import { AppSettingsService } from
  './core/services/app-settings.service';

import { SeoService } from
  './core/services/seo.service';


@Component({

  selector: 'app-root',

  standalone: true,

  imports: [

    RouterOutlet,

    Header,

    Footer,

    MobileNavigation,

    MaintenanceComponent

  ],

  templateUrl: './app.component.html',

  styleUrl: './app.component.scss'

})
export class App {

  // ==========================================
  // CORE SERVICES
  // ==========================================

  private readonly router =
    inject(Router);

  private readonly destroyRef =
    inject(DestroyRef);

  private readonly appSettingsService =
    inject(AppSettingsService);

  private readonly seoService =
    inject(SeoService);


  // ==========================================
  // VIP ENTITLEMENT INITIALIZATION
  // ==========================================

  readonly vipEntitlementService =
    inject(VipEntitlementService);


  // ==========================================
  // MAINTENANCE STATE
  // ==========================================

  readonly maintenanceMode =
    this.appSettingsService.maintenanceMode;


  // ==========================================
  // CURRENT ROUTE
  // ==========================================

  private readonly currentUrl =
    signal(this.router.url);


  // ==========================================
  // MAINTENANCE EXEMPT ROUTES
  // ==========================================

  private readonly maintenanceExemptRoutes =
    new Set<string>([

      '/support',

      '/login',

      '/register',

      '/forgot-password',

      '/account',

      '/payment/callback'

    ]);


  // ==========================================
  // CURRENT ROUTE PATH
  // ==========================================

  readonly currentPath = computed(() => {

    const urlTree =
      this.router.parseUrl(
        this.currentUrl()
      );

    const segments =
      urlTree.root.children[PRIMARY_OUTLET]
        ?.segments ?? [];

    return '/' + segments
      .map(segment => segment.path)
      .join('/');

  });


  // ==========================================
  // ROUTE EXEMPTION
  // ==========================================

  readonly isMaintenanceExemptRoute =
    computed(() =>

      this.maintenanceExemptRoutes.has(
        this.currentPath()
      )

    );


  // ==========================================
  // EFFECTIVE MAINTENANCE STATE
  // ==========================================

  readonly showMaintenance = computed(() =>

    this.maintenanceMode() &&

    !this.isMaintenanceExemptRoute()

  );


  // ==========================================
  // INITIALIZATION
  // ==========================================

  constructor() {

    // ROUTER SYNCHRONIZATION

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

        this.seoService.updatePage(
          this.currentPath(),
          this.showMaintenance()
        );

      });


    // REACTIVE SEO SYNCHRONIZATION

    effect(() => {

      this.seoService.updatePage(

        this.currentPath(),

        this.showMaintenance()

      );

    });

  }

}