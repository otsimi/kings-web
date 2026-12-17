import {
    Component,
    input,
    signal
  } from '@angular/core';
  
  import {
    ComponentFixture,
    TestBed
  } from '@angular/core/testing';
  
  import { By } from '@angular/platform-browser';
  
  import { provideRouter } from '@angular/router';
  
  
  // =============================================
  // COMPONENT UNDER TEST
  // =============================================
  
  import { Home } from './home.component';
  
  
  // =============================================
  // SHARED COMPONENTS
  // =============================================
  
  import { CategoryCard } from
    '../../shared/components/category-card/category-card.component';
  
  import { PredictionCard } from
    '../../shared/components/prediction-card/prediction-card.component';
  
  import { BannerAd } from
    '../../shared/components/banner-ad/banner-ad.component';
  
  import { InFeedAd } from
    '../../shared/components/in-feed-ad/in-feed-ad.component';
  
  import { SidebarAd } from
    '../../shared/components/sidebar-ad/sidebar-ad.component';
  
  import { VipCard } from
    '../../shared/components/vip-card/vip-card/vip-card.component';
  
  
  // =============================================
  // SERVICES
  // =============================================
  
  import { PredictionService } from
    '../../core/services/prediction.service';
  
  import { AdvertisementService } from
    '../../core/services/advertisement.service';
  
  import { BackendAuthService } from
    '../../core/services/backend-auth.service';
  
  
  // =============================================
  // CONSTANTS
  // =============================================
  
  import { GamesCategory } from
    '../../core/services/constants/games-category';
  
  
  // =============================================
  // CHILD COMPONENT STUBS
  // =============================================
  
  @Component({
    selector: 'app-banner-ad',
    standalone: true,
    template: ''
  })
  class BannerAdStub {}
  
  
  @Component({
    selector: 'app-category-card',
    standalone: true,
    template: ''
  })
  class CategoryCardStub {
  
    readonly category = input<unknown>();
  
  }
  
  
  @Component({
    selector: 'app-prediction-card',
    standalone: true,
    template: ''
  })
  class PredictionCardStub {
  
    readonly prediction = input<unknown>();
  
    readonly showResult = input(false);
  
    readonly showResults = input(false);
  
    readonly isPast = input(false);
  
    readonly isLocked = input(false);
  
    readonly locked = input(false);
  
    readonly showOutcome = input(false);
  
  }
  
  
  @Component({
    selector: 'app-in-feed-ad',
    standalone: true,
    template: ''
  })
  class InFeedAdStub {}
  
  
  @Component({
    selector: 'app-sidebar-ad',
    standalone: true,
    template: ''
  })
  class SidebarAdStub {}
  
  
  @Component({
    selector: 'app-vip-card',
    standalone: true,
    template: ''
  })
  class VipCardStub {}
  
  
  // =============================================
  // HOMEPAGE ADVERTISEMENT TEST SUITE
  // =============================================
  
  describe('Home - Advertisement Integration', () => {
  
    let fixture: ComponentFixture<Home>;
  
    let component: Home;
  
  
    // ===========================================
    // REACTIVE TEST STATE
    // ===========================================
  
    const bannerEligible = signal(true);
  
    const navigationInProgress = signal(false);
  
    const loading = signal(false);
  
    const error = signal<string | null>(null);
  
    const currentPredictions = signal<[]>([]);
  
    const pastPredictions = signal<[]>([]);
  
    const today = signal('17/12/2026');
  
  
    // ===========================================
    // SERVICE SPIES
    // ===========================================
  
    let canRenderSpy: jasmine.Spy;
  
    let canDisplaySpy: jasmine.Spy;
  
    let startListeningSpy: jasmine.Spy;
  
    let stopListeningSpy: jasmine.Spy;
  
    let retrySpy: jasmine.Spy;
  
  
    // ===========================================
    // TEST INITIALIZATION
    // ===========================================
  
    beforeEach(async () => {
  
      bannerEligible.set(true);
  
      navigationInProgress.set(false);
  
      loading.set(false);
  
      error.set(null);
  
      currentPredictions.set([]);
  
      pastPredictions.set([]);
  
  
      // =========================================
      // ADVERTISEMENT SERVICE MOCK
      // =========================================
  
      canRenderSpy = jasmine
        .createSpy('canRender')
        .and.callFake(
          (placement: string): boolean => {
  
            return placement === 'banner' &&
              bannerEligible();
  
          }
        );
  
  
      canDisplaySpy = jasmine
        .createSpy('canDisplay')
        .and.callFake(
          (placement: string): boolean => {
  
            return placement === 'banner' &&
              bannerEligible() &&
              !navigationInProgress();
  
          }
        );
  
  
      // =========================================
      // PREDICTION SERVICE MOCK
      // =========================================
  
      startListeningSpy =
        jasmine.createSpy('startListening');
  
      stopListeningSpy =
        jasmine.createSpy('stopListening');
  
      retrySpy =
        jasmine.createSpy('retry');
  
  
      const predictionServiceMock = {
  
        loading: loading.asReadonly(),
  
        error: error.asReadonly(),
  
        currentPredictions:
          currentPredictions.asReadonly(),
  
        pastPredictions:
          pastPredictions.asReadonly(),
  
        today: today.asReadonly(),
  
        startListening: startListeningSpy,
  
        stopListening: stopListeningSpy,
  
        retry: retrySpy
  
      };
  
  
      // =========================================
      // TESTBED CONFIGURATION
      // =========================================
  
      await TestBed.configureTestingModule({
  
        imports: [
          Home
        ],
  
        providers: [
  
          provideRouter([]),
  
          {
            provide: PredictionService,
            useValue: predictionServiceMock
          },
  
          {
            provide: AdvertisementService,
            useValue: {
  
              canRender: canRenderSpy,
  
              canDisplay: canDisplaySpy,
  
              navigating:
                navigationInProgress.asReadonly()
  
            }
          },
  
          {
            provide: BackendAuthService,
            useValue: {}
          }
  
        ],
  
        teardown: {
          destroyAfterEach: true
        }
  
      })
  
        .overrideComponent(Home, {
  
          remove: {
  
            imports: [
              CategoryCard,
              PredictionCard,
              BannerAd,
              InFeedAd,
              SidebarAd,
              VipCard
            ]
  
          },
  
          add: {
  
            imports: [
              CategoryCardStub,
              PredictionCardStub,
              BannerAdStub,
              InFeedAdStub,
              SidebarAdStub,
              VipCardStub
            ]
  
          }
  
        })
  
        .compileComponents();
  
  
      fixture =
        TestBed.createComponent(Home);
  
      component =
        fixture.componentInstance;
  
    });
  
  
    // ===========================================
    // TEST UTILITIES
    // ===========================================
  
    function render(): void {
  
      fixture.detectChanges();
  
    }
  
  
    function getBanners() {
  
      return fixture.debugElement.queryAll(
        By.directive(BannerAdStub)
      );
  
    }
  
  
    function getBannerSections(): HTMLElement[] {
  
      const host =
        fixture.nativeElement as HTMLElement;
  
      return Array.from(
        host.querySelectorAll<HTMLElement>(
          '.banner-ad-section'
        )
      );
  
    }
  
  
    // ===========================================
    // 1. COMPONENT CREATION
    // ===========================================
  
    it('should create the homepage', () => {
  
      render();
  
      expect(component).toBeTruthy();
  
    });
  
  
    // ===========================================
    // 2. CENTRALIZED ELIGIBILITY
    // ===========================================
  
    it('should use centralized banner advertisement eligibility', () => {
  
      render();
  
      expect(component.showBannerAd())
        .toBeTrue();
  
      expect(canRenderSpy)
        .toHaveBeenCalledWith('banner');
  
    });
  
  
    // ===========================================
    // 3. TWO BANNER PLACEMENTS
    // ===========================================
  
    it('should render both top and bottom banners when eligible', () => {
  
      render();
  
      expect(getBanners().length).toBe(2);
  
    });
  
  
    // ===========================================
    // 4. INDEPENDENT BANNER SECTIONS
    // ===========================================
  
    it('should render each banner in a separate advertisement section', () => {
  
      render();
  
      const sections = getBannerSections();
  
      expect(sections.length).toBe(2);
  
      sections.forEach(section => {
  
        expect(
          section.querySelectorAll(
            'app-banner-ad'
          ).length
        ).toBe(1);
  
      });
  
    });
  
  
    // ===========================================
    // 5. INITIAL INELIGIBILITY
    // ===========================================
  
    it('should not render banners when initially ineligible', () => {
  
      bannerEligible.set(false);
  
      render();
  
      expect(component.showBannerAd())
        .toBeFalse();
  
      expect(getBanners().length).toBe(0);
  
      expect(getBannerSections().length).toBe(0);
  
    });
  
  
    // ===========================================
    // 6. RUNTIME DISABLING
    // ===========================================
  
    it('should remove both banner sections when eligibility is revoked', () => {
  
      render();
  
      expect(getBanners().length).toBe(2);
  
      bannerEligible.set(false);
  
      render();
  
      expect(getBanners().length).toBe(0);
  
      expect(getBannerSections().length).toBe(0);
  
    });
  
  
    // ===========================================
    // 7. RUNTIME ENABLING
    // ===========================================
  
    it('should restore both banner sections when eligibility returns', () => {
  
      bannerEligible.set(false);
  
      render();
  
      expect(getBanners().length).toBe(0);
  
      bannerEligible.set(true);
  
      render();
  
      expect(getBanners().length).toBe(2);
  
      expect(getBannerSections().length).toBe(2);
  
    });
  
  
    // ===========================================
    // 8. CHANGE DETECTION STABILITY
    // ===========================================
  
    it('should preserve both banner instances during repeated change detection', () => {
  
      render();
  
      const initial = getBanners().map(
        banner => banner.componentInstance
      );
  
      render();
  
      render();
  
      const current = getBanners().map(
        banner => banner.componentInstance
      );
  
      expect(current.length).toBe(2);
  
      expect(current[0]).toBe(initial[0]);
  
      expect(current[1]).toBe(initial[1]);
  
    });
  
  
    // ===========================================
    // 9. NAVIGATION STABILITY
    // ===========================================
  
    it('should retain both banners during navigation while rendering remains eligible', () => {
  
      render();
  
      const initial = getBanners().map(
        banner => banner.componentInstance
      );
  
      navigationInProgress.set(true);
  
      render();
  
      expect(component.showBannerAd())
        .toBeTrue();
  
      expect(getBanners().length).toBe(2);
  
      expect(getBanners()[0].componentInstance)
        .toBe(initial[0]);
  
      expect(getBanners()[1].componentInstance)
        .toBe(initial[1]);
  
      navigationInProgress.set(false);
  
      render();
  
      expect(getBanners()[0].componentInstance)
        .toBe(initial[0]);
  
      expect(getBanners()[1].componentInstance)
        .toBe(initial[1]);
  
    });
  
  
    // ===========================================
    // 10. PREDICTION INITIALIZATION
    // ===========================================
  
    it('should preserve free prediction initialization', () => {
  
      render();
  
      expect(startListeningSpy)
        .toHaveBeenCalledOnceWith(
          GamesCategory.FREE
        );
  
    });
  
  
    // ===========================================
    // 11. PREDICTION RETRY
    // ===========================================
  
    it('should preserve prediction retry functionality', () => {
  
      render();
  
      component.retryPredictions();
  
      expect(retrySpy)
        .toHaveBeenCalledTimes(1);
  
      expect(getBanners().length).toBe(2);
  
    });
  
  
    // ===========================================
    // 12. COMPONENT CLEANUP
    // ===========================================
  
    it('should stop prediction listening when the homepage is destroyed', () => {
  
      render();
  
      fixture.destroy();
  
      expect(stopListeningSpy)
        .toHaveBeenCalledTimes(1);
  
    });
  
  });
  