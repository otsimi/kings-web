import {
  ComponentFixture,
  TestBed,
  fakeAsync,
  flushMicrotasks,
  tick
} from '@angular/core/testing';

import {
  signal,
  PLATFORM_ID
} from '@angular/core';

import {
  AdContainerComponent
} from './ad-container.component';

import type {
  DisplayAdPlacement
} from './ad-container.component';

import {
  AdvertisementService
} from '../../../core/services/advertisement.service';

import {
  AdSenseService
} from '../../../core/services/adsense.service';

import {
  AD_DIMENSIONS,
  AD_LABEL,
  AD_LIFECYCLE
} from '../../../core/services/constants/ad.config';

import type {
  AdMode,
  AdStatus
} from '../../../core/services/models/advertisement.model';


describe('AdContainerComponent', () => {

  let fixture: ComponentFixture<AdContainerComponent>;

  let component: AdContainerComponent;

  let adSenseService: jasmine.SpyObj<AdSenseService>;

  let canDisplaySpy: jasmine.Spy;

  let canRenderSpy: jasmine.Spy;

let navigationInProgress:
ReturnType<typeof signal<boolean>>;

  let getAdSlotSpy: jasmine.Spy;

  let getClientIdSpy: jasmine.Spy;

  let currentMode: ReturnType<typeof signal<AdMode>>;

  let placementEnabled: ReturnType<typeof signal<boolean>>;

  let currentAdStatus: AdStatus;

  let mutationCallback: MutationCallback | undefined;

  let resizeCallback: ResizeObserverCallback | undefined;

  let mutationDisconnectSpy: jasmine.Spy;

  let resizeDisconnectSpy: jasmine.Spy;

  let mutationObserveSpy: jasmine.Spy;

  let resizeObserveSpy: jasmine.Spy;

  let originalMutationObserver: typeof MutationObserver;

  let originalResizeObserver: typeof ResizeObserver;

  let availableWidth: number;

  const publisherId = 'ca-pub-1676660293658637';

  const slots: Record<DisplayAdPlacement, string> = {

    banner: '1111111111',

    'in-feed': '2222222222',

    sidebar: '3333333333'

  };


  // ===========================================
  // MOCK OBSERVERS
  // ===========================================

  class MockMutationObserver {

    constructor(callback: MutationCallback) {

      mutationCallback = callback;

    }

    observe = mutationObserveSpy;

    disconnect = mutationDisconnectSpy;

    takeRecords(): MutationRecord[] {

      return [];

    }

  }


  class MockResizeObserver {

    constructor(callback: ResizeObserverCallback) {

      resizeCallback = callback;

    }

    observe = resizeObserveSpy;

    disconnect = resizeDisconnectSpy;

    unobserve(): void {}

  }


  // ===========================================
  // TEST SETUP
  // ===========================================

  beforeEach(async () => {

    currentMode = signal<AdMode>('placeholder');

    placementEnabled = signal(true);
    navigationInProgress = signal(false);

    currentAdStatus = 'loading';

    availableWidth = 300;

    mutationCallback = undefined;

    resizeCallback = undefined;


    // -----------------------------------------
    // MOCK BROWSER OBSERVERS
    // -----------------------------------------

    originalMutationObserver =
      window.MutationObserver;

    originalResizeObserver =
      window.ResizeObserver;

    mutationDisconnectSpy =
      jasmine.createSpy('mutationDisconnect');

    resizeDisconnectSpy =
      jasmine.createSpy('resizeDisconnect');

    mutationObserveSpy =
      jasmine.createSpy('mutationObserve');

    resizeObserveSpy =
      jasmine.createSpy('resizeObserve');

    window.MutationObserver =
      MockMutationObserver as unknown as typeof MutationObserver;

    window.ResizeObserver =
      MockResizeObserver as unknown as typeof ResizeObserver;


    // -----------------------------------------
    // MOCK ELEMENT DIMENSIONS
    // -----------------------------------------

    spyOn(
      HTMLElement.prototype,
      'getBoundingClientRect'
    ).and.callFake(() => {

      return new DOMRect(
        0,
        0,
        availableWidth,
        250
      );

    });


    // -----------------------------------------
    // MOCK ADVERTISEMENT SERVICE
    // -----------------------------------------

    canRenderSpy =
jasmine.createSpy('canRender')
  .and.callFake(() => {

    return (
      placementEnabled() &&
      currentMode() !== 'disabled'
    );

  });


canDisplaySpy =
jasmine.createSpy('canDisplay')
  .and.callFake(() => {

    return (
      placementEnabled() &&
      currentMode() !== 'disabled' &&
      !navigationInProgress()
    );

  });

    getAdSlotSpy =
      jasmine.createSpy('getAdSlot')
        .and.callFake(
          (placement: DisplayAdPlacement) => {

            return slots[placement] ?? '';

          }
        );

    getClientIdSpy =
      jasmine.createSpy('getAdSenseClientId')
        .and.returnValue(publisherId);

        const advertisementServiceMock = {

          mode: currentMode.asReadonly(),

          canDisplay: canDisplaySpy,

          canRender: canRenderSpy,

          getAdSlot: getAdSlotSpy,

          getAdSenseClientId: getClientIdSpy

        };


    // -----------------------------------------
    // MOCK ADSENSE SERVICE
    // -----------------------------------------

    adSenseService =
      jasmine.createSpyObj<AdSenseService>(
        'AdSenseService',
        [
          'initializeAd',
          'getAdStatus'
        ]
      );

    adSenseService.initializeAd
      .and.resolveTo(true);

    adSenseService.getAdStatus
      .and.callFake(() => currentAdStatus);


    // -----------------------------------------
    // CONFIGURE TESTBED
    // -----------------------------------------

    await TestBed.configureTestingModule({

      imports: [

        AdContainerComponent

      ],

      providers: [

        {
          provide: AdvertisementService,
          useValue: advertisementServiceMock
        },

        {
          provide: AdSenseService,
          useValue: adSenseService
        },

        {
          provide: PLATFORM_ID,
          useValue: 'browser'
        }

      ]

    }).compileComponents();

    fixture = TestBed.createComponent(
      AdContainerComponent
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput(
      'placement',
      'banner'
    );

  });


  // ===========================================
  // TEST CLEANUP
  // ===========================================

  afterEach(() => {

    try {

      fixture?.destroy();

    } finally {

      window.MutationObserver =
        originalMutationObserver;

      window.ResizeObserver =
        originalResizeObserver;

    }

  });


  // ===========================================
  // TEST HELPERS
  // ===========================================

  function render(): void {

    fixture.detectChanges();

    TestBed.flushEffects();

    fixture.detectChanges();

  }


  function renderAsync(): void {

    render();

    flushMicrotasks();

    render();

    flushMicrotasks();

    fixture.detectChanges();

  }


  function destroyAndFlush(): void {
    fixture.destroy();
    flushMicrotasks();
  }

  function query(
    selector: string
  ): HTMLElement | null {

    const root =
      fixture.nativeElement as HTMLElement;

    return root.querySelector<HTMLElement>(
      selector
    );

  }


  function requireElement(
    selector: string
  ): HTMLElement {

    const element = query(selector);

    if (!element) {

      throw new Error(
        `Expected element: ${selector}`
      );

    }

    return element;

  }


  function setPlacement(
    placement: DisplayAdPlacement
  ): void {

    fixture.componentRef.setInput(
      'placement',
      placement
    );

  }


  function enableLiveMode(): void {

    currentMode.set('live');

  }


  function notifyMutation(): void {

    if (!mutationCallback) {

      throw new Error(
        'MutationObserver was not initialized.'
      );

    }

    mutationCallback(
      [],
      {} as MutationObserver
    );

  }


  function notifyResize(): void {

    if (!resizeCallback) {

      throw new Error(
        'ResizeObserver was not initialized.'
      );

    }

    resizeCallback(
      [],
      {} as ResizeObserver
    );

  }


  function createDeferred<T>(): {

    promise: Promise<T>;

    resolve: (value: T) => void;

    reject: (reason?: unknown) => void;

  } {

    let resolve!: (value: T) => void;

    let reject!: (reason?: unknown) => void;

    const promise = new Promise<T>(
      (res, rej) => {

        resolve = res;

        reject = rej;

      }
    );

    return {

      promise,

      resolve,

      reject

    };

  }


  // ===========================================
  // 1. COMPONENT INITIALIZATION
  // ===========================================

  describe('Initialization', () => {

    it('should create the component', () => {

      render();

      expect(component).toBeTruthy();

    });


    it('should initialize in placeholder mode', () => {

      render();

      expect(component.mode())
        .toBe('placeholder');

      expect(component.isPlaceholder())
        .toBeTrue();

      expect(component.isLive())
        .toBeFalse();

    });


    it('should expose the configured advertisement label', () => {

      render();

      expect(component.label)
        .toBe(AD_LABEL);

      expect(
        requireElement('.ad-label')
          .textContent?.trim()
      ).toBe(AD_LABEL);

    });

  });


  // ===========================================
  // 2. ADVERTISEMENT PLACEMENTS
  // ===========================================

  describe('Advertisement placements', () => {

    it('should render a banner advertisement', () => {

      setPlacement('banner');

      render();

      expect(query('.ad-banner'))
        .not.toBeNull();

      expect(query('.ad-in-feed'))
        .toBeNull();

      expect(query('.ad-sidebar'))
        .toBeNull();

    });


    it('should render an in-feed advertisement', () => {

      setPlacement('in-feed');

      render();

      expect(query('.ad-in-feed'))
        .not.toBeNull();

    });


    it('should render a sidebar advertisement', () => {

      setPlacement('sidebar');

      render();

      expect(query('.ad-sidebar'))
        .not.toBeNull();

    });


    it('should render the correct banner title', () => {

      setPlacement('banner');

      render();

      expect(
        requireElement('.ad-placeholder-title')
          .textContent?.trim()
      ).toBe('Banner Advertisement');

    });


    it('should render the correct in-feed title', () => {

      setPlacement('in-feed');

      render();

      expect(
        requireElement('.ad-placeholder-title')
          .textContent?.trim()
      ).toBe('In-feed Advertisement');

    });


    it('should render the correct sidebar title', () => {

      setPlacement('sidebar');

      render();

      expect(
        requireElement('.ad-placeholder-title')
          .textContent?.trim()
      ).toBe('Sidebar Advertisement');

    });

  });


  // ===========================================
  // 3. PLACEHOLDER RENDERING
  // ===========================================

  describe('Placeholder rendering', () => {

    it('should render a development placeholder', () => {

      render();

      expect(query('.ad-placeholder'))
        .not.toBeNull();

      expect(query('.ad-placeholder-mode'))
        .not.toBeNull();

    });


    it('should display the development description', () => {

      render();

      expect(
        requireElement(
          '.ad-placeholder-description'
        ).textContent?.trim()
      ).toBe('Development placeholder');

    });


    it('should not render an AdSense element in placeholder mode', () => {

      render();

      expect(query('ins.adsbygoogle'))
        .toBeNull();

    });


    it('should never initialize AdSense in placeholder mode', fakeAsync(() => {

      renderAsync();

      expect(component.status())
        .toBe('ready');

      expect(adSenseService.initializeAd)
        .not.toHaveBeenCalled();

      expect(mutationObserveSpy)
        .not.toHaveBeenCalled();

      expect(resizeObserveSpy)
        .not.toHaveBeenCalled();

    }));

  });


  // ===========================================
  // 4. ADVERTISEMENT ELIGIBILITY
  // ===========================================

  describe('Advertisement eligibility', () => {

    it('should hide advertisements when the placement is ineligible', () => {

      placementEnabled.set(false);

      render();

      expect(component.canDisplay())
        .toBeFalse();

      expect(query('.ad-container'))
        .toBeNull();

    });


    it('should hide advertisements in disabled mode', () => {

      currentMode.set('disabled');

      render();

      expect(query('.ad-container'))
        .toBeNull();

      expect(component.status())
        .toBe('disabled');

    });


    it('should hide an existing placeholder when eligibility changes', () => {

      render();

      expect(query('.ad-placeholder'))
        .not.toBeNull();

      placementEnabled.set(false);

      render();

      expect(query('.ad-container'))
        .toBeNull();

    });


    it('should restore the placeholder when eligibility returns', () => {

      placementEnabled.set(false);

      render();

      expect(query('.ad-container'))
        .toBeNull();

      placementEnabled.set(true);

      render();

      expect(query('.ad-placeholder'))
        .not.toBeNull();

    });


    it('should not initialize live advertisements on ineligible routes', fakeAsync(() => {

      enableLiveMode();

      placementEnabled.set(false);

      renderAsync();

      expect(query('ins.adsbygoogle'))
        .toBeNull();

      expect(adSenseService.initializeAd)
        .not.toHaveBeenCalled();

    }));

  });


  // ===========================================
  // 5. LIVE ADVERTISEMENT RENDERING
  // ===========================================

  describe('Live advertisement rendering', () => {

    it('should render the AdSense INS element', fakeAsync(() => {

      enableLiveMode();

      renderAsync();

      expect(query('ins.adsbygoogle'))
        .not.toBeNull();

      expect(query('.ad-placeholder'))
        .toBeNull();

      expect(query('.ad-live-mode'))
        .not.toBeNull();

      destroyAndFlush();


    }));


    it('should bind the configured publisher ID', fakeAsync(() => {

      enableLiveMode();

      renderAsync();

      const element =
        requireElement('ins.adsbygoogle');

      expect(
        element.getAttribute('data-ad-client')
      ).toBe(publisherId);

      destroyAndFlush();


    }));


    it('should bind the correct placement slot', fakeAsync(() => {

      setPlacement('sidebar');

      enableLiveMode();

      renderAsync();

      const element =
        requireElement('ins.adsbygoogle');

      expect(
        element.getAttribute('data-ad-slot')
      ).toBe(slots.sidebar);

      destroyAndFlush();


    }));


    it('should configure responsive AdSense attributes', fakeAsync(() => {

      enableLiveMode();

      renderAsync();

      const element =
        requireElement('ins.adsbygoogle');

      expect(
        element.getAttribute('data-ad-format')
      ).toBe('auto');

      expect(
        element.getAttribute(
          'data-full-width-responsive'
        )
      ).toBe('true');

      destroyAndFlush();


    }));

  });


  // ===========================================
  // 6. ADVERTISEMENT INITIALIZATION
  // ===========================================

  describe('Advertisement initialization', () => {

    it('should initialize an eligible live advertisement', fakeAsync(() => {

      enableLiveMode();

      renderAsync();

      const element =
        requireElement('ins.adsbygoogle');

      expect(adSenseService.initializeAd)
        .toHaveBeenCalledOnceWith(
          element,
          'banner'
        );

      destroyAndFlush();


    }));


    it('should prevent duplicate initialization during change detection', fakeAsync(() => {

      enableLiveMode();

      renderAsync();

      renderAsync();

      renderAsync();

      expect(adSenseService.initializeAd)
        .toHaveBeenCalledTimes(1);

      destroyAndFlush();


    }));


    it('should wait when the advertisement has zero available width', fakeAsync(() => {

      availableWidth = 0;

      enableLiveMode();

      renderAsync();

      expect(adSenseService.initializeAd)
        .not.toHaveBeenCalled();

      expect(resizeObserveSpy)
        .toHaveBeenCalledTimes(1);

      expect(component.status())
        .toBe('loading');

      destroyAndFlush();


    }));


    it('should initialize when sufficient width becomes available', fakeAsync(() => {

      availableWidth = 0;

      enableLiveMode();

      renderAsync();

      availableWidth = 300;

      notifyResize();

      flushMicrotasks();

      render();

      expect(adSenseService.initializeAd)
        .toHaveBeenCalledTimes(1);

      expect(resizeDisconnectSpy)
        .toHaveBeenCalled();

      destroyAndFlush();


    }));

  });


  // ===========================================
  // 7. ADVERTISEMENT STATUS
  // ===========================================

  describe('Advertisement status', () => {

    it('should expose the loading status', fakeAsync(() => {

      currentAdStatus = 'loading';

      enableLiveMode();

      renderAsync();

      expect(component.status())
        .toBe('loading');

      expect(component.isLoading())
        .toBeTrue();

      expect(query('.ad-loading'))
        .not.toBeNull();

      destroyAndFlush();


    }));


    it('should update the status when an advertisement is filled', fakeAsync(() => {

      enableLiveMode();

      renderAsync();

      currentAdStatus = 'displayed';

      notifyMutation();

      render();

      expect(component.status())
        .toBe('displayed');

      expect(component.isDisplayed())
        .toBeTrue();

      expect(query('.ad-displayed'))
        .not.toBeNull();

    }));


    it('should update the status when an advertisement is unfilled', fakeAsync(() => {

      enableLiveMode();

      renderAsync();

      const originalElement =
        requireElement('ins.adsbygoogle');

      currentAdStatus = 'no-fill';

      notifyMutation();

      render();

      expect(component.hasNoFill())
        .toBeTrue();

      expect(query('.ad-no-fill'))
        .not.toBeNull();

      expect(query('ins.adsbygoogle'))
        .toBe(originalElement);

      expect(adSenseService.initializeAd)
        .toHaveBeenCalledTimes(1);

    }));


    it('should handle unsuccessful advertisement initialization', fakeAsync(() => {

      adSenseService.initializeAd
        .and.resolveTo(false);

      enableLiveMode();

      renderAsync();

      expect(component.status())
        .toBe('error');

      expect(component.hasError())
        .toBeTrue();

      expect(query('.ad-error'))
        .not.toBeNull();

    }));

  });


  // ===========================================
  // 8. LIFECYCLE AND ASYNCHRONOUS SAFETY
  // ===========================================

  describe('Lifecycle and asynchronous safety', () => {

    it('should disconnect observers when destroyed', fakeAsync(() => {

      enableLiveMode();

      renderAsync();

      expect(mutationObserveSpy)
        .toHaveBeenCalled();

      fixture.destroy();

      expect(mutationDisconnectSpy)
        .toHaveBeenCalled();

    }));


    it('should disconnect the resize observer when destroyed', fakeAsync(() => {

      availableWidth = 0;

      enableLiveMode();

      renderAsync();

      expect(resizeObserveSpy)
        .toHaveBeenCalled();

      fixture.destroy();

      expect(resizeDisconnectSpy)
        .toHaveBeenCalled();

    }));


    it('should ignore initialization results after eligibility is revoked', fakeAsync(() => {

      const deferred = createDeferred<boolean>();

      adSenseService.initializeAd
        .and.returnValue(deferred.promise);

      enableLiveMode();

      renderAsync();

      expect(adSenseService.initializeAd)
        .toHaveBeenCalledTimes(1);

      placementEnabled.set(false);

      render();

      deferred.resolve(true);

      flushMicrotasks();

      render();

      expect(component.status())
        .toBe('disabled');

      expect(query('.ad-container'))
        .toBeNull();

      expect(mutationObserveSpy)
        .not.toHaveBeenCalled();

    }));


    it('should ignore initialization results after component destruction', fakeAsync(() => {

      const deferred = createDeferred<boolean>();

      adSenseService.initializeAd
        .and.returnValue(deferred.promise);

      enableLiveMode();

      renderAsync();

      expect(adSenseService.initializeAd)
        .toHaveBeenCalledTimes(1);

      fixture.destroy();

      deferred.resolve(true);

      flushMicrotasks();

      expect(mutationObserveSpy)
        .not.toHaveBeenCalled();

    }));

  });


  // ===========================================
  // 9. RESPONSIVE DIMENSIONS
  // ===========================================

  describe('Responsive dimensions', () => {

    it('should expose the configured banner dimensions', () => {

      setPlacement('banner');

      render();

      expect(component.minHeight())
        .toBe(AD_DIMENSIONS.banner.minHeight);

      expect(component.mobileMinHeight())
        .toBe(AD_DIMENSIONS.banner.mobileMinHeight);

      expect(component.maxWidth())
        .toBeNull();

      const content =
        requireElement('.ad-content');

      expect(
        content.style
          .getPropertyValue('--ad-min-height')
          .trim()
      ).toBe(
        `${AD_DIMENSIONS.banner.minHeight}px`
      );

      expect(
        content.style
          .getPropertyValue('--ad-mobile-min-height')
          .trim()
      ).toBe(
        `${AD_DIMENSIONS.banner.mobileMinHeight}px`
      );

    });


    it('should expose the configured in-feed dimensions', () => {

      setPlacement('in-feed');

      render();

      expect(component.minHeight())
        .toBe(AD_DIMENSIONS.inFeed.minHeight);

      expect(component.mobileMinHeight())
        .toBe(AD_DIMENSIONS.inFeed.minHeight);

      expect(component.maxWidth())
        .toBeNull();

    });


    it('should expose the configured sidebar dimensions', () => {

      setPlacement('sidebar');

      render();

      expect(component.minHeight())
        .toBe(AD_DIMENSIONS.sidebar.minHeight);

      expect(component.mobileMinHeight())
        .toBe(AD_DIMENSIONS.sidebar.minHeight);

      expect(component.maxWidth())
        .toBe(AD_DIMENSIONS.sidebar.maxWidth);

      expect(
        requireElement('.ad-container')
          .style.maxWidth
      ).toBe(
        `${AD_DIMENSIONS.sidebar.maxWidth}px`
      );

    });

  });


  // Phase 9.2.7.6.4 — deterministic lifecycle regression tests
  describe('Advertisement hardening', () => {
    let now: number;
    const widthTimeout = AD_LIFECYCLE.availableWidthTimeoutMs;
    const fillTimeout = AD_LIFECYCLE.fillTimeoutMs;

    beforeEach(() => {
      now = 0;
      spyOn(performance, 'now').and.callFake(() => now);
    });

    function advance(ms: number): void {
      now += ms;
      tick(ms);
      render();
    }

    it('should stop waiting at the width deadline', fakeAsync(() => {
      availableWidth = 0;
      enableLiveMode();
      renderAsync();
      advance(widthTimeout - 1);
      expect(component.status()).toBe('loading');
      advance(1);
      expect(component.status()).toBe('error');
      expect(resizeDisconnectSpy).toHaveBeenCalled();
      availableWidth = 300;
      notifyResize();
      flushMicrotasks();
      expect(adSenseService.initializeAd).not.toHaveBeenCalled();
      destroyAndFlush();
    }));

    it('should cancel the width deadline after layout becomes available', fakeAsync(() => {
      availableWidth = 0;
      enableLiveMode();
      renderAsync();
      advance(widthTimeout - 1);
      availableWidth = 300;
      notifyResize();
      flushMicrotasks();
      advance(1);
      expect(component.status()).toBe('loading');
      expect(adSenseService.initializeAd).toHaveBeenCalledTimes(1);
      destroyAndFlush();
    }));

    it('should start the fill deadline only after SDK submission', fakeAsync(() => {
      const deferred = createDeferred<boolean>();
      adSenseService.initializeAd.and.returnValue(deferred.promise);
      enableLiveMode();
      renderAsync();
      advance(fillTimeout);
      expect(component.status()).toBe('loading');
      deferred.resolve(true);
      flushMicrotasks();
      advance(fillTimeout - 1);
      expect(component.status()).toBe('loading');
      advance(1);
      expect(component.status()).toBe('timeout');
      destroyAndFlush();
    }));

    it('should retain the same live element at the fill deadline', fakeAsync(() => {
      enableLiveMode();
      renderAsync();
      const element = requireElement('ins.adsbygoogle');
      advance(fillTimeout - 1);
      expect(component.status()).toBe('loading');
      advance(1);
      expect(component.hasTimedOut()).toBeTrue();
      expect(query('.ad-timeout')).not.toBeNull();
      expect(query('ins.adsbygoogle')).toBe(element);
      expect(adSenseService.initializeAd).toHaveBeenCalledTimes(1);
      destroyAndFlush();
    }));

    for (const outcome of ['displayed', 'no-fill'] as const) {
      it(`should accept ${outcome} after a fill timeout`, fakeAsync(() => {
        enableLiveMode();
        renderAsync();
        const element = requireElement('ins.adsbygoogle');
        advance(fillTimeout);
        expect(component.status()).toBe('timeout');
        currentAdStatus = outcome;
        notifyMutation();
        render();
        expect(component.status()).toBe(outcome);
        expect(component.hasTimedOut()).toBeFalse();
        expect(query('ins.adsbygoogle')).toBe(element);
        expect(adSenseService.initializeAd).toHaveBeenCalledTimes(1);
        destroyAndFlush();
      }));

      it(`should cancel the fill timer on ${outcome}`, fakeAsync(() => {
        enableLiveMode();
        renderAsync();
        currentAdStatus = outcome;
        notifyMutation();
        render();
        expect(component.status()).toBe(outcome);
        // fakeAsync detects a remaining timer before fixture teardown.
      }));
    }

    it('should preserve the fill deadline and element across navigation', fakeAsync(() => {
      enableLiveMode();
      renderAsync();
      const element = requireElement('ins.adsbygoogle');
      const half = Math.floor(fillTimeout / 2);
      advance(half);
      navigationInProgress.set(true);
      renderAsync();
      expect(query('ins.adsbygoogle')).toBe(element);
      advance(fillTimeout - half);
      navigationInProgress.set(false);
      renderAsync();
      expect(component.status()).toBe('timeout');
      expect(query('ins.adsbygoogle')).toBe(element);
      expect(adSenseService.initializeAd).toHaveBeenCalledTimes(1);
      destroyAndFlush();
    }));

    it('should cancel pending fill work when eligibility is revoked', fakeAsync(() => {
      enableLiveMode();
      renderAsync();
      placementEnabled.set(false);
      renderAsync();
      expect(component.status()).toBe('disabled');
      expect(query('ins.adsbygoogle')).toBeNull();
      // No pending timer should survive the fakeAsync boundary.
    }));

    it('should cancel pending width work when eligibility is revoked', fakeAsync(() => {
      availableWidth = 0;
      enableLiveMode();
      renderAsync();
      placementEnabled.set(false);
      renderAsync();
      expect(component.status()).toBe('disabled');
      expect(adSenseService.initializeAd).not.toHaveBeenCalled();
    }));

    it('should replace the live element when placement changes', fakeAsync(() => {
      enableLiveMode();
      renderAsync();
      const original = requireElement('ins.adsbygoogle');
      setPlacement('sidebar');
      renderAsync();
      const replacement = requireElement('ins.adsbygoogle');
      expect(replacement).not.toBe(original);
      expect(replacement.getAttribute('data-ad-slot')).toBe(slots.sidebar);
      expect(adSenseService.initializeAd).toHaveBeenCalledTimes(2);
      expect(adSenseService.initializeAd).toHaveBeenCalledWith(replacement, 'sidebar');
      destroyAndFlush();
    }));

    it('should bind both responsive dimensions for every placement', () => {
      for (const placement of ['banner', 'in-feed', 'sidebar'] as const) {
        setPlacement(placement);
        render();
        const content = requireElement('.ad-content');
        const dimensions = placement === 'banner' ? AD_DIMENSIONS.banner :
          placement === 'in-feed' ? AD_DIMENSIONS.inFeed : AD_DIMENSIONS.sidebar;
        const mobile = placement === 'banner' ? AD_DIMENSIONS.banner.mobileMinHeight : dimensions.minHeight;
        expect(content.style.getPropertyValue('--ad-min-height').trim()).toBe(`${dimensions.minHeight}px`);
        expect(content.style.getPropertyValue('--ad-mobile-min-height').trim()).toBe(`${mobile}px`);
      }
    });
  });

});
