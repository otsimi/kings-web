import {
    TestBed
  } from '@angular/core/testing';
  
  import {
    Router,
    DefaultUrlSerializer,
    NavigationStart,
    NavigationEnd,
    NavigationCancel,
    NavigationError,
    NavigationSkipped,
    NavigationCancellationCode,
    NavigationSkippedCode,
    Event as RouterEvent
  } from '@angular/router';
  
  import {
    Subject
  } from 'rxjs';
  
  import {
    AdvertisementService
  } from './advertisement.service';
  
  import {
    AD_CONFIG
  } from './constants/ad.config';
  
  import {
    environment
  } from '../../../environments/environment';
  
  
  describe('AdvertisementService', () => {
  
    let service: AdvertisementService;
  
    let routerEvents: Subject<RouterEvent>;
  
    let router: {
      url: string;
      events: ReturnType<Subject<RouterEvent>['asObservable']>;
      parseUrl: jasmine.Spy;
    };
  
    let originalProduction: boolean;
  
  
    // ===========================================
    // TEST SETUP
    // ===========================================
  
    beforeEach(() => {
  
      originalProduction = environment.production;
  
      environment.production = false;
  
      routerEvents = new Subject<RouterEvent>();
  
      const serializer = new DefaultUrlSerializer();
  
      router = {
  
        url: '/',
  
        events: routerEvents.asObservable(),
  
        parseUrl: jasmine
          .createSpy('parseUrl')
          .and.callFake(
            (url: string) => serializer.parse(url)
          )
  
      };
  
      TestBed.configureTestingModule({
  
        providers: [
  
          AdvertisementService,
  
          {
            provide: Router,
            useValue: router
          }
  
        ]
  
      });
  
      service = TestBed.inject(
        AdvertisementService
      );
  
    });
  
  
    afterEach(() => {
  
      environment.production = originalProduction;
  
      routerEvents.complete();
  
    });
  
  
    // ===========================================
    // NAVIGATION TEST HELPER
    // ===========================================
  
    function navigateTo(url: string): void {
  
      routerEvents.next(
        new NavigationStart(1, url)
      );
  
      router.url = url;
  
      routerEvents.next(
        new NavigationEnd(1, url, url)
      );
  
    }
  
  
    // ===========================================
    // 1. SERVICE INITIALIZATION
    // ===========================================
  
    describe('Initialization', () => {
  
      it('should create the service', () => {
  
        expect(service).toBeTruthy();
  
      });
  
    });
  
  
    // ===========================================
    // 2. ADVERTISEMENT MODES
    // ===========================================
  
    describe('Advertisement modes', () => {
  
      it('should use placeholder mode in development', () => {
  
        expect(service.mode())
          .toBe('placeholder');
  
      });
  
  
      it('should identify placeholder mode', () => {
  
        expect(service.isPlaceholderMode())
          .toBeTrue();
  
      });
  
  
      it('should not enable live mode in development', () => {
  
        expect(service.isLiveMode())
          .toBeFalse();
  
      });
  
  
      it('should disable ads when runtime advertising is disabled', () => {
  
        service.disableAdvertisements();
  
        expect(service.mode())
          .toBe('disabled');
  
        expect(service.isPlaceholderMode())
          .toBeFalse();
  
        expect(service.isLiveMode())
          .toBeFalse();
  
      });
  
    });
  
  
    // ===========================================
    // 3. PLACEMENT ELIGIBILITY
    // ===========================================
  
    describe('Placement eligibility', () => {
  
      it('should enable banner advertisements', () => {
  
        expect(service.bannerEnabled())
          .toBeTrue();
  
        expect(service.canDisplay('banner'))
          .toBeTrue();
  
      });
  
  
      it('should enable in-feed advertisements', () => {
  
        expect(service.inFeedEnabled())
          .toBeTrue();
  
        expect(service.canDisplay('in-feed'))
          .toBeTrue();
  
      });
  
  
      it('should enable sidebar advertisements', () => {
  
        expect(service.sidebarEnabled())
          .toBeTrue();
  
        expect(service.canDisplay('sidebar'))
          .toBeTrue();
  
      });
  
  
      it('should keep rewarded advertisements disabled', () => {
  
        expect(service.rewardedEnabled())
          .toBeFalse();
  
        expect(service.canDisplay('rewarded'))
          .toBeFalse();
  
      });
  
  
      it('should keep anchor advertisements disabled', () => {
  
        expect(service.anchorEnabled())
          .toBeFalse();
  
        expect(service.canDisplay('anchor'))
          .toBeFalse();
  
      });
  
    });
  
  
    // ===========================================
    // 4. PUBLISHER ID AND AD SLOTS
    // ===========================================
  
    describe('AdSense configuration', () => {
  
      it('should return the configured publisher ID', () => {
  
        expect(service.getPublisherId())
          .toBe(
            AD_CONFIG.adsense.publisherId.trim()
          );
  
      });
  
  
      it('should recognize a valid publisher ID', () => {
  
        expect(service.hasValidPublisherId())
          .toBeTrue();
  
      });
  
  
      it('should normalize the AdSense client ID', () => {
  
        expect(service.getAdSenseClientId())
          .toBe('ca-pub-1676660293658637');
  
      });
  
  
      it('should reject empty display advertisement slots', () => {
  
        expect(service.hasValidAdSlot('banner'))
          .toBeFalse();
  
        expect(service.hasValidAdSlot('in-feed'))
          .toBeFalse();
  
        expect(service.hasValidAdSlot('sidebar'))
          .toBeFalse();
  
      });
  
  
      it('should return empty AdSense slots for unsupported placements', () => {
  
        expect(service.getAdSlot('rewarded'))
          .toBe('');
  
        expect(service.getAdSlot('anchor'))
          .toBe('');
  
      });
  
    });
  
  
    // ===========================================
    // 5. ROUTE EXCLUSIONS
    // ===========================================
  
    describe('Route exclusions', () => {
  
      it('should allow advertisements on the home route', () => {
  
        expect(service.isRouteExcluded('/'))
          .toBeFalse();
  
      });
  
  
      it('should allow advertisements on free prediction routes', () => {
  
        expect(
          service.isRouteExcluded(
            '/predictions/free'
          )
        ).toBeFalse();
  
      });
  
  
      it('should exclude all configured restricted routes', () => {
  
        for (
          const route of AD_CONFIG.excludedRoutes
        ) {
  
          expect(
            service.isRouteExcluded(route)
          )
            .withContext(`Restricted route: ${route}`)
            .toBeTrue();
  
        }
  
      });
  
  
      it('should exclude child routes of restricted routes', () => {
  
        expect(
          service.isRouteExcluded('/account/profile')
        ).toBeTrue();
  
        expect(
          service.isRouteExcluded('/vip/history')
        ).toBeTrue();
  
      });
  
  
      it('should exclude restricted routes with query parameters', () => {
  
        expect(
          service.isRouteExcluded(
            '/login?returnUrl=%2Fvip'
          )
        ).toBeTrue();
  
      });
  
  
      it('should exclude restricted routes with URL fragments', () => {
  
        expect(
          service.isRouteExcluded(
            '/account#profile'
          )
        ).toBeTrue();
  
      });
  
  
      it('should normalize route case and trailing slashes', () => {
  
        expect(
          service.isRouteExcluded('/VIP/')
        ).toBeTrue();
  
        expect(
          service.isRouteExcluded('/ACCOUNT')
        ).toBeTrue();
  
      });
  
  
      it('should exclude invalid routes when URL parsing fails', () => {
  
        router.parseUrl.and.throwError(
          'Invalid URL'
        );
  
        expect(
          service.isRouteExcluded('/invalid')
        ).toBeTrue();
  
      });
  
    });
  
  
    // ===========================================
    // 6. NAVIGATION LIFECYCLE
    // ===========================================
  
    describe('Navigation lifecycle', () => {
  
      it('should suppress advertisements during navigation', () => {
  
        routerEvents.next(
          new NavigationStart(1, '/vip')
        );
  
        expect(service.navigating())
          .toBeTrue();
  
        expect(service.adsEnabled())
          .toBeFalse();
  
      });
  
  
      it('should disable advertisements after navigating to an excluded route', () => {
  
        navigateTo('/checkout');
  
        expect(service.currentRoute())
          .toBe('/checkout');
  
        expect(service.navigating())
          .toBeFalse();
  
        expect(service.isExcludedRoute())
          .toBeTrue();
  
        expect(service.adsEnabled())
          .toBeFalse();
  
        expect(service.bannerEnabled())
          .toBeFalse();
  
        expect(service.inFeedEnabled())
          .toBeFalse();
  
        expect(service.sidebarEnabled())
          .toBeFalse();
  
      });
  
  
      it('should restore advertisements when returning to an allowed route', () => {
  
        navigateTo('/vip');
  
        expect(service.adsEnabled())
          .toBeFalse();
  
        navigateTo('/predictions/free');
  
        expect(service.adsEnabled())
          .toBeTrue();
  
        expect(service.bannerEnabled())
          .toBeTrue();
  
      });
  
  
      it('should restore navigation state after cancellation or failure', () => {
  
        routerEvents.next(
          new NavigationStart(1, '/vip')
        );
  
        routerEvents.next(
          new NavigationCancel(
            1,
            '/vip',
            'Navigation cancelled',
            NavigationCancellationCode.GuardRejected
          )
        );
  
        expect(service.navigating())
          .toBeFalse();
  
        expect(service.adsEnabled())
          .toBeTrue();
  
        routerEvents.next(
          new NavigationStart(2, '/checkout')
        );
  
        routerEvents.next(
          new NavigationError(
            2,
            '/checkout',
            new Error('Navigation failed')
          )
        );
  
        expect(service.navigating())
          .toBeFalse();
  
        expect(service.adsEnabled())
          .toBeTrue();
  
      });
  
  
      it('should restore state when navigation is skipped', () => {
  
        routerEvents.next(
          new NavigationStart(1, '/')
        );
  
        routerEvents.next(
          new NavigationSkipped(
            1,
            '/',
            'Same URL navigation',
            NavigationSkippedCode.IgnoredSameUrlNavigation
          )
        );
  
        expect(service.navigating())
          .toBeFalse();
  
        expect(service.currentRoute())
          .toBe('/');
  
        expect(service.adsEnabled())
          .toBeTrue();
  
      });
  
    });
  
  
    // ===========================================
    // 7. IN-FEED ADVERTISEMENT POSITIONING
    // ===========================================
  
    describe('In-feed advertisement positioning', () => {
  
      it('should return the configured interval', () => {
  
        expect(service.getInFeedInterval())
          .toBe(2);
  
      });
  
  
      it('should display ads after every two predictions', () => {
  
        expect(
          service.shouldDisplayInFeedAd(1, 6)
        ).toBeTrue();
  
        expect(
          service.shouldDisplayInFeedAd(3, 6)
        ).toBeTrue();
  
      });
  
  
      it('should not display ads at non-matching positions', () => {
  
        expect(
          service.shouldDisplayInFeedAd(0, 6)
        ).toBeFalse();
  
        expect(
          service.shouldDisplayInFeedAd(2, 6)
        ).toBeFalse();
  
        expect(
          service.shouldDisplayInFeedAd(4, 6)
        ).toBeFalse();
  
      });
  
  
      it('should not display an ad after the final prediction', () => {
  
        expect(
          service.shouldDisplayInFeedAd(5, 6)
        ).toBeFalse();
  
        expect(
          service.shouldDisplayInFeedAd(1, 2)
        ).toBeFalse();
  
      });
  
  
      it('should reject invalid indexes', () => {
  
        for (
          const index of [
            -1,
            1.5,
            6,
            NaN,
            Infinity
          ]
        ) {
  
          expect(
            service.shouldDisplayInFeedAd(index, 6)
          ).toBeFalse();
  
        }
  
      });
  
  
      it('should reject invalid or insufficient list sizes', () => {
  
        for (
          const total of [
            -1,
            0,
            1,
            2.5,
            NaN,
            Infinity
          ]
        ) {
  
          expect(
            service.shouldDisplayInFeedAd(0, total)
          ).toBeFalse();
  
        }
  
      });
  
  
      it('should suppress in-feed ads on excluded routes', () => {
  
        navigateTo('/vip');
  
        expect(
          service.shouldDisplayInFeedAd(1, 6)
        ).toBeFalse();
  
      });
  
    });
  
  
    // ===========================================
    // 8. RUNTIME ADVERTISEMENT CONTROLS
    // ===========================================
  
    describe('Runtime advertisement controls', () => {
  
      it('should disable all advertisement placements', () => {
  
        service.disableAdvertisements();
  
        expect(service.adsEnabled())
          .toBeFalse();
  
        expect(service.bannerEnabled())
          .toBeFalse();
  
        expect(service.inFeedEnabled())
          .toBeFalse();
  
        expect(service.sidebarEnabled())
          .toBeFalse();
  
        expect(service.rewardedEnabled())
          .toBeFalse();
  
        expect(service.anchorEnabled())
          .toBeFalse();
  
      });
  
  
      it('should restore eligible advertisements when enabled again', () => {
  
        service.disableAdvertisements();
  
        expect(service.adsEnabled())
          .toBeFalse();
  
        service.enableAdvertisements();
  
        expect(service.adsEnabled())
          .toBeTrue();
  
        expect(service.mode())
          .toBe('placeholder');
  
        expect(service.bannerEnabled())
          .toBeTrue();
  
      });
  
  
      it('should not override route exclusions when enabled again', () => {
  
        navigateTo('/vip');
  
        service.disableAdvertisements();
  
        service.enableAdvertisements();
  
        expect(service.adsEnabled())
          .toBeFalse();
  
        expect(service.bannerEnabled())
          .toBeFalse();
  
        expect(service.inFeedEnabled())
          .toBeFalse();
  
        expect(service.sidebarEnabled())
          .toBeFalse();
  
      });
  
    });
  
  });