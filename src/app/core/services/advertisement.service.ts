import {
  Injectable,
  computed,
  inject,
  signal,
  DestroyRef,
} from '@angular/core';

import {
  Router,
  NavigationStart,
  NavigationEnd,
  NavigationCancel,
  NavigationError,
  NavigationSkipped
} from '@angular/router';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import type {
  AdMode,
  AdPlacement,
  AdvertisementConfiguration
} from './models/advertisement.model';

import {
  environment
} from '../../../environments/environment';

import {
  AD_CONFIG,
  REWARDED_AD_CONFIG,
  LIVE_REWARDED_ADS_APPROVED
} from './constants/ad.config';

import {
  AppSettingsService
} from './app-settings.service';


@Injectable({
  providedIn: 'root'
})
export class AdvertisementService {

  // ===========================================
  // DEPENDENCIES
  // ===========================================

  private readonly router = inject(Router);

  private readonly destroyRef = inject(DestroyRef);


  // ===========================================
  // CONFIGURATION
  // ===========================================

  private readonly config:
    AdvertisementConfiguration = AD_CONFIG;


  // ===========================================
  // STATE
  // ===========================================

  private readonly currentRouteState = signal(
    this.router.url
  );

  private readonly navigatingState = signal(false);

  private readonly runtimeEnabledState = signal(true);

  private readonly appSettingsService =
  inject(AppSettingsService);


  // ===========================================
  // PUBLIC STATE
  // ===========================================

  readonly currentRoute =
    this.currentRouteState.asReadonly();

  readonly navigating =
    this.navigatingState.asReadonly();


  // ===========================================
  // ADVERTISEMENT MODE
  // ===========================================

  readonly mode = computed<AdMode>(() => {

    if (!this.appSettingsService.adsEnabled()) {
      return 'disabled';
    }

    if (environment.production &&
        !this.appSettingsService.isServerReady()) {
      return 'disabled';
    }

    if (
      !this.config.enabled ||
      !this.runtimeEnabledState()
    ) {
      return 'disabled';
    }

    if (this.config.mode === 'disabled') {
      return 'disabled';
    }

    // Never request live ads in development.

    if (!environment.production) {
      return 'placeholder';
    }

    // Production advertisements require
    // explicit live configuration.

    if (this.config.mode !== 'live') {
      return 'disabled';
    }

    if (!this.hasValidPublisherId()) {
      return 'disabled';
    }

    return 'live';

  });

  // ===========================================
// REWARDED ADVERTISEMENT MODE
// ===========================================

readonly rewardedMode = computed<AdMode>(() => {

  if (
    !this.appSettingsService.adsEnabled() ||
    !this.appSettingsService.rewardedAdsEnabled() ||
    !this.runtimeEnabledState() ||
    !this.config.placements.rewardedEnabled
  ) {
    return 'disabled';
  }

  // DEVELOPMENT SIMULATION

  if (!environment.production) {

    return REWARDED_AD_CONFIG.developmentSimulationEnabled
      ? 'placeholder'
      : 'disabled';

  }

  // PRODUCTION SAFEGUARDS

  if (
    !this.appSettingsService.isServerReady() ||
    !LIVE_REWARDED_ADS_APPROVED ||
    !this.hasValidRewardedAdUnit()
  ) {
    return 'disabled';
  }

  return 'live';

});

  // ===========================================
  // ROUTE ELIGIBILITY
  // ===========================================

  readonly isExcludedRoute = computed(() => {

    return this.isRouteExcluded(
      this.currentRoute()
    );

  });


  // ===========================================
  // GLOBAL VISIBILITY
  // ===========================================

  readonly adsEnabled = computed(() => {

    return (
      this.mode() !== 'disabled' &&
      !this.navigating() &&
      !this.isExcludedRoute()
    );

  });

  // ===========================================
// ADVERTISEMENT RENDERING ELIGIBILITY
// ===========================================

readonly canRenderAdvertisements = computed(() => {

  return (
    this.mode() !== 'disabled' &&
    !this.isExcludedRoute()
  );

});


  // ===========================================
  // PLACEMENT VISIBILITY
  // ===========================================

  readonly bannerEnabled = computed(() =>
    this.canDisplay('banner')
  );

  readonly inFeedEnabled = computed(() =>
    this.canDisplay('in-feed')
  );

  readonly sidebarEnabled = computed(() =>
    this.canDisplay('sidebar')
  );

  readonly rewardedEnabled = computed(() =>
    this.canDisplay('rewarded')
  );

  readonly anchorEnabled = computed(() =>
    this.canDisplay('anchor')
  );




  // ===========================================
  // MODE HELPERS
  // ===========================================

  readonly isPlaceholderMode = computed(() =>
    this.mode() === 'placeholder'
  );

  readonly isLiveMode = computed(() =>
    this.mode() === 'live'
  );

  readonly isRewardedLiveMode = computed(() =>
  this.rewardedMode() === 'live'
);

readonly isRewardedPlaceholderMode = computed(() =>
  this.rewardedMode() === 'placeholder'
);




  // ===========================================
  // CONSTRUCTOR
  // ===========================================

  constructor() {

    this.observeNavigation();

  }


  // ===========================================
  // NAVIGATION OBSERVER
  // ===========================================

  private observeNavigation(): void {

    this.router.events
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(event => {

        if (event instanceof NavigationStart) {

          this.navigatingState.set(true);

        } else if (
          event instanceof NavigationEnd
        ) {

          this.currentRouteState.set(
            event.urlAfterRedirects
          );

          this.navigatingState.set(false);

        } else if (
          event instanceof NavigationCancel ||
          event instanceof NavigationError ||
          event instanceof NavigationSkipped
        ) {

          this.currentRouteState.set(
            this.router.url
          );

          this.navigatingState.set(false);

        }

      });

  }



  // ===========================================
  // ROUTE EXCLUSION
  // ===========================================

  isRouteExcluded(url: string): boolean {

    const currentPath =
      this.normalizeRoute(url);

    if (currentPath === '/__invalid_route__') {
      return true;
    }

    return this.config.excludedRoutes.some(
      route => {

        const excludedPath =
          this.normalizeRoute(route);

        return (
          currentPath === excludedPath ||
          currentPath.startsWith(
            `${excludedPath}/`
          )
        );

      }
    );

  }


  // ===========================================
  // NORMALIZE ROUTE
  // ===========================================

  private normalizeRoute(url: string): string {

    try {

      const tree = this.router.parseUrl(url);

      const primary =
        tree.root.children['primary'];

      const segments =
        primary?.segments.map(
          segment => segment.path
        ) ?? [];

      return (
        '/' + segments.join('/')
      ).toLowerCase().replace(/\/+$/, '') || '/';

    } catch {

      // Invalid routes should not display ads.

      return '/__invalid_route__';

    }

  }


  // ===========================================
  // PLACEMENT ELIGIBILITY
  // ===========================================

  // ===========================================
// PLACEMENT DISPLAY ELIGIBILITY
// ===========================================

canDisplay(placement: AdPlacement): boolean {

  if (placement === 'rewarded') {

    return (
      this.rewardedMode() !== 'disabled' &&
      !this.navigating() &&
      !this.isExcludedRoute()
    );

  }

  return (
    this.adsEnabled() &&
    this.isPlacementConfigured(placement)
  );

}


// ===========================================
// PLACEMENT RENDERING ELIGIBILITY
// ===========================================

canRender(placement: AdPlacement): boolean {

  if (placement === 'rewarded') {

    return (
      this.rewardedMode() !== 'disabled' &&
      !this.isExcludedRoute()
    );

  }

  return (
    this.canRenderAdvertisements() &&
    this.isPlacementConfigured(placement)
  );

}


// ===========================================
// PLACEMENT CONFIGURATION
// ===========================================

private isPlacementConfigured(
  placement: AdPlacement
): boolean {

  if (placement === 'anchor') {
    return false;
  }

  if (placement === 'rewarded') {

    return this.rewardedMode() !== 'disabled';

  }

  let enabled = false;

  switch (placement) {

    case 'banner':
      enabled = this.config.placements.bannerEnabled &&
        this.appSettingsService.bannerAdsEnabled();
      break;

    case 'in-feed':
      enabled = this.config.placements.inFeedEnabled &&
        this.appSettingsService.inFeedAdsEnabled();
      break;

    case 'sidebar':
      enabled = this.config.placements.sidebarEnabled &&
        this.appSettingsService.sidebarAdsEnabled();
      break;

    default:
      return false;

  }

  if (!enabled) {
    return false;
  }

  if (this.isLiveMode()) {
    return this.hasValidAdSlot(placement);
  }

  return this.isPlaceholderMode();

}



  // ===========================================
  // ADSENSE PUBLISHER ID
  // ===========================================

  getPublisherId(): string {

    return this.config.adsense.publisherId.trim();

  }


  getAdSenseClientId(): string {

    const publisherId = this.getPublisherId();

    if (!this.hasValidPublisherId()) {
      return '';
    }

    return publisherId.startsWith('ca-')
      ? publisherId
      : `ca-${publisherId}`;

  }


  hasValidPublisherId(): boolean {

    return /^(ca-)?pub-\d{16}$/.test(
      this.getPublisherId()
    );

  }


  // ===========================================
  // ADSENSE SLOT CONFIGURATION
  // ===========================================

  getAdSlot(placement: AdPlacement): string {

    const slots = this.config.adsense.slots;

    switch (placement) {

      case 'banner':
        return slots.banner.trim();

      case 'in-feed':
        return slots.inFeed.trim();

      case 'sidebar':
        return slots.sidebar.trim();

      default:
        return '';

    }

  }


  hasValidAdSlot(placement: AdPlacement): boolean {

    return /^\d+$/.test(
      this.getAdSlot(placement)
    );

  }



// =============================================
// GOOGLE AD MANAGER CONFIGURATION
// =============================================

getAdManagerNetworkCode(): string {

  return this.config.adManager.networkCode.trim();

}


getRewardedAdUnit(): string {

  return this.config.adManager.rewardedAdUnit.trim();

}


hasValidRewardedAdUnit(): boolean {

  const networkCode = this.getAdManagerNetworkCode();

  const adUnit = this.getRewardedAdUnit();

  return (

    /^\d+$/.test(networkCode) &&

    adUnit.startsWith(`/${networkCode}/`) &&

    /^\/\d+(\/[A-Za-z0-9_.-]+)+$/.test(adUnit)

  );

}



  // ===========================================
  // IN-FEED ADVERTISEMENT INTERVAL
  // ===========================================

  getInFeedInterval(): number {

    const interval = AD_CONFIG.inFeedInterval;

    return Number.isSafeInteger(interval) &&
      interval > 0
        ? interval
        : 2;

  }


  // ===========================================
  // IN-FEED ADVERTISEMENT POSITION
  // ===========================================

  shouldDisplayInFeedAd(
    index: number,
    totalItems: number
  ): boolean {

    if (!this.canRender('in-feed')) {

      return false;

    }

    if (
      !Number.isSafeInteger(index) ||
      !Number.isSafeInteger(totalItems) ||
      index < 0 ||
      totalItems <= 0 ||
      index >= totalItems - 1
    ) {

      return false;

    }

    return (
      (index + 1) % this.getInFeedInterval() === 0
    );

  }


  // ===========================================
  // RUNTIME ADVERTISEMENT CONTROL
  // ===========================================

  disableAdvertisements(): void {

    this.runtimeEnabledState.set(false);

  }


  enableAdvertisements(): void {

    this.runtimeEnabledState.set(true);
  }



}
