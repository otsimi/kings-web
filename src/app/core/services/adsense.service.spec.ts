import {
    TestBed,
    fakeAsync,
    flushMicrotasks,
    tick
  } from '@angular/core/testing';
  
  import {
    PLATFORM_ID
  } from '@angular/core';
  
  import {
    DOCUMENT
  } from '@angular/common';
  
  import {
    AdSenseService
  } from './adsense.service';
  
  import {
    AdvertisementService
  } from './advertisement.service';
  
  import {
    AD_SDK
  } from './constants/ad.config';
  
  import {
    environment
  } from '../../../environments/environment';
  
  
  describe('AdSenseService', () => {
  
    let service: AdSenseService;
  
    let advertisementService:
      jasmine.SpyObj<AdvertisementService>;
  
    let mockDocument: Document;
  
    let mockWindow: {
      location: {
        hostname: string;
        protocol: string;
      };
      adsbygoogle: {
        push: jasmine.Spy;
      };
    };
  
    let scriptAppendSpy: jasmine.Spy;
  
    let originalProduction: boolean;
  
    const publisherId =
      'ca-pub-1676660293658637';
  
    const slotId = '1234567890';
  
  
    // ===========================================
    // TEST SETUP
    // ===========================================
  
    beforeEach(() => {
  
      originalProduction =
        environment.production;
  
      environment.production = true;
  
      mockWindow = {
  
        location: {
  
          hostname: 'example.com',
  
          protocol: 'https:'
  
        },
  
        adsbygoogle: {
  
          push: jasmine.createSpy('push')
  
        }
  
      };
  
      // Detached document prevents external
      // advertising script execution.
  
      mockDocument =
        document.implementation.createHTMLDocument(
          'AdSense Test'
        );
  
      Object.defineProperty(
        mockDocument,
        'defaultView',
        {
          configurable: true,
          value: mockWindow
        }
      );
  
      scriptAppendSpy = spyOn(
        mockDocument.head,
        'appendChild'
      ).and.callThrough();
  
  
      advertisementService =
        jasmine.createSpyObj<AdvertisementService>(
          'AdvertisementService',
          [
            'isLiveMode',
            'adsEnabled',
            'hasValidPublisherId',
            'bannerEnabled',
            'inFeedEnabled',
            'sidebarEnabled',
            'getAdSenseClientId',
            'getAdSlot',
            'canDisplay'
          ]
        );
  
      advertisementService
        .isLiveMode.and.returnValue(true);
  
      advertisementService
        .adsEnabled.and.returnValue(true);
  
      advertisementService
        .hasValidPublisherId.and.returnValue(true);
  
      advertisementService
        .bannerEnabled.and.returnValue(true);
  
      advertisementService
        .inFeedEnabled.and.returnValue(true);
  
      advertisementService
        .sidebarEnabled.and.returnValue(true);
  
      advertisementService
        .getAdSenseClientId.and.returnValue(
          publisherId
        );
  
      advertisementService
        .getAdSlot.and.returnValue(slotId);
  
      advertisementService
        .canDisplay.and.returnValue(true);
  
  
      TestBed.configureTestingModule({
  
        providers: [
  
          AdSenseService,
  
          {
            provide: AdvertisementService,
            useValue: advertisementService
          },
  
          {
            provide: DOCUMENT,
            useValue: mockDocument
          },
  
          {
            provide: PLATFORM_ID,
            useValue: 'browser'
          }
  
        ]
  
      });
  
      service = TestBed.inject(
        AdSenseService
      );
  
    });
  
  
    afterEach(() => {
  
      environment.production =
        originalProduction;
  
      mockDocument.head.innerHTML = '';
  
      mockDocument.body.innerHTML = '';
  
    });
  
  
    // ===========================================
    // TEST HELPERS
    // ===========================================
  
    function getSdkScript(): HTMLScriptElement {
  
      const script =
        mockDocument.getElementById(
          'kings-adsense-sdk'
        );
  
      if (!script) {
  
        throw new Error(
          'Expected AdSense SDK script.'
        );
  
      }
  
      return script as HTMLScriptElement;
  
    }
  
  
    function completeSdkLoading(): void {
  
      getSdkScript().dispatchEvent(
        new Event('load')
      );
  
      flushMicrotasks();
  
    }
  
  
    function failSdkLoading(): void {
  
      getSdkScript().dispatchEvent(
        new Event('error')
      );
  
      flushMicrotasks();
  
    }
  
  
    function createAdElement(): HTMLElement {
  
      const element =
        mockDocument.createElement('ins');
  
      element.classList.add('adsbygoogle');
  
      element.setAttribute(
        'data-ad-client',
        publisherId
      );
  
      element.setAttribute(
        'data-ad-slot',
        slotId
      );
  
      mockDocument.body.appendChild(element);
  
      spyOn(
        element,
        'getBoundingClientRect'
      ).and.returnValue(
        new DOMRect(0, 0, 300, 250)
      );
  
      return element;
  
    }
  
  
    // ===========================================
    // 1. SERVICE INITIALIZATION
    // ===========================================
  
    describe('Initialization', () => {
  
      it('should create the service', () => {
  
        expect(service).toBeTruthy();
  
      });
  
  
      it('should start with idle status', () => {
  
        expect(service.status()).toBe('idle');
  
        expect(service.error()).toBeNull();
  
        expect(service.isReady()).toBeFalse();
  
        expect(service.isLoading()).toBeFalse();
  
        expect(service.hasError()).toBeFalse();
  
      });
  
    });
  
  
    // ===========================================
    // 2. SDK ELIGIBILITY
    // ===========================================
  
    describe('SDK eligibility', () => {
  
      it('should allow an eligible production environment', () => {
  
        expect(service.canLoadSdk())
          .toBeTrue();
  
      });
  
  
      it('should prevent SDK loading in development', fakeAsync(() => {
  
        environment.production = false;
  
        let result: boolean | undefined;
  
        service.initialize().then(value => {
  
          result = value;
  
        });
  
        flushMicrotasks();
  
        expect(result).toBeFalse();
  
        expect(service.status())
          .toBe('disabled');
  
        expect(scriptAppendSpy)
          .not.toHaveBeenCalled();
  
      }));
  
  
      it('should prevent SDK loading on localhost', () => {
  
        for (const hostname of [
  
          'localhost',
  
          '127.0.0.1',
  
          '0.0.0.0',
  
          '::1',
  
          '[::1]',
  
          'app.localhost'
  
        ]) {
  
          mockWindow.location.hostname =
            hostname;
  
          expect(service.canLoadSdk())
            .withContext(hostname)
            .toBeFalse();
  
        }
  
      });
  
  
      it('should reject insecure HTTP connections', () => {
  
        mockWindow.location.protocol =
          'http:';
  
        expect(service.canLoadSdk())
          .toBeFalse();
  
      });
  
  
      it('should reject non-live advertisement modes', () => {
  
        advertisementService
          .isLiveMode.and.returnValue(false);
  
        expect(service.canLoadSdk())
          .toBeFalse();
  
      });
  
  
      it('should reject globally disabled advertisements', () => {
  
        advertisementService
          .adsEnabled.and.returnValue(false);
  
        expect(service.canLoadSdk())
          .toBeFalse();
  
      });
  
  
      it('should reject invalid publisher IDs', () => {
  
        advertisementService
          .hasValidPublisherId.and.returnValue(false);
  
        expect(service.canLoadSdk())
          .toBeFalse();
  
      });
  
  
      it('should reject when all display placements are disabled', () => {
  
        advertisementService
          .bannerEnabled.and.returnValue(false);
  
        advertisementService
          .inFeedEnabled.and.returnValue(false);
  
        advertisementService
          .sidebarEnabled.and.returnValue(false);
  
        expect(service.canLoadSdk())
          .toBeFalse();
  
      });
  
  
      it('should allow SDK loading when one placement is enabled', () => {
  
        advertisementService
          .bannerEnabled.and.returnValue(false);
  
        advertisementService
          .inFeedEnabled.and.returnValue(false);
  
        advertisementService
          .sidebarEnabled.and.returnValue(true);
  
        expect(service.canLoadSdk())
          .toBeTrue();
  
      });
  
    });
  
  
    // ===========================================
    // 3. SDK LOADING AND CONCURRENCY
    // ===========================================
  
    describe('SDK loading', () => {
  
      it('should insert the configured SDK script', fakeAsync(() => {
  
        service.initialize();
  
        const script = getSdkScript();
  
        expect(script.src).toBe(
          `${AD_SDK.adsenseUrl}?client=${publisherId}`
        );
  
        expect(script.async).toBeTrue();
  
        expect(script.crossOrigin)
          .toBe('anonymous');
  
        expect(service.status())
          .toBe('loading');
  
        expect(service.isLoading())
          .toBeTrue();
  
        completeSdkLoading();
  
      }));
  
  
      it('should transition to ready after SDK loading', fakeAsync(() => {
  
        let result: boolean | undefined;
  
        service.initialize().then(value => {
  
          result = value;
  
        });
  
        completeSdkLoading();
  
        expect(result).toBeTrue();
  
        expect(service.status())
          .toBe('ready');
  
        expect(service.isReady())
          .toBeTrue();
  
        expect(service.error())
          .toBeNull();
  
      }));
  
  
      it('should share concurrent initialization requests', fakeAsync(() => {
  
        const first = service.initialize();
  
        const second = service.initialize();
  
        const third = service.initialize();
  
        expect(first).toBe(second);
  
        expect(second).toBe(third);
  
        expect(scriptAppendSpy)
          .toHaveBeenCalledTimes(1);
  
        completeSdkLoading();
  
      }));
  
  
      it('should not reload an initialized SDK', fakeAsync(() => {
  
        service.initialize();
  
        completeSdkLoading();
  
        let result: boolean | undefined;
  
        service.initialize().then(value => {
  
          result = value;
  
        });
  
        flushMicrotasks();
  
        expect(result).toBeTrue();
  
        expect(scriptAppendSpy)
          .toHaveBeenCalledTimes(1);
  
      }));
  
  
      it('should recheck eligibility after SDK loading', fakeAsync(() => {
  
        let result: boolean | undefined;
  
        service.initialize().then(value => {
  
          result = value;
  
        });
  
        advertisementService
          .adsEnabled.and.returnValue(false);
  
        completeSdkLoading();
  
        expect(result).toBeFalse();
  
        expect(service.status())
          .toBe('disabled');
  
      }));
  
    });
  
  
    // ===========================================
    // 4. SDK FAILURE AND RECOVERY
    // ===========================================
  
    describe('SDK failure and recovery', () => {
  
      it('should handle script loading errors', fakeAsync(() => {
  
        let result: boolean | undefined;
  
        service.initialize().then(value => {
  
          result = value;
  
        });
  
        failSdkLoading();
  
        expect(result).toBeFalse();
  
        expect(service.status())
          .toBe('error');
  
        expect(service.hasError())
          .toBeTrue();
  
        expect(service.error()).toBe(
          'Failed to load Google AdSense SDK.'
        );
  
        expect(
          mockDocument.getElementById(
            'kings-adsense-sdk'
          )
        ).toBeNull();
  
      }));
  
  
      it('should handle SDK loading timeout', fakeAsync(() => {
  
        let result: boolean | undefined;
  
        service.initialize().then(value => {
  
          result = value;
  
        });
  
        tick(AD_SDK.scriptTimeoutMs);
  
        flushMicrotasks();
  
        expect(result).toBeFalse();
  
        expect(service.status())
          .toBe('error');
  
        expect(service.error()).toBe(
          'Google AdSense SDK loading timed out.'
        );
  
        expect(
          mockDocument.getElementById(
            'kings-adsense-sdk'
          )
        ).toBeNull();
  
      }));
  
  
      it('should support retry after a loading failure', fakeAsync(() => {
  
        service.initialize();
  
        failSdkLoading();
  
        let result: boolean | undefined;
  
        service.retryInitialization()
          .then(value => {
  
            result = value;
  
          });
  
        completeSdkLoading();
  
        expect(result).toBeTrue();
  
        expect(service.isReady())
          .toBeTrue();
  
        expect(service.error())
          .toBeNull();
  
        expect(scriptAppendSpy)
          .toHaveBeenCalledTimes(2);
  
      }));
  
  
      it('should reject an existing SDK script', fakeAsync(() => {
  
        const script =
          mockDocument.createElement('script');
  
        script.src =
          `${AD_SDK.adsenseUrl}?client=${publisherId}`;
  
        mockDocument.head.appendChild(script);
  
        scriptAppendSpy.calls.reset();
  
        let result: boolean | undefined;
  
        service.initialize().then(value => {
  
          result = value;
  
        });
  
        flushMicrotasks();
  
        expect(result).toBeFalse();
  
        expect(service.status())
          .toBe('error');
  
        expect(scriptAppendSpy)
          .not.toHaveBeenCalled();
  
      }));
  
  
      it('should handle script insertion failures', fakeAsync(() => {
  
        scriptAppendSpy.and.throwError(
          'DOM insertion failed'
        );
  
        let result: boolean | undefined;
  
        service.initialize().then(value => {
  
          result = value;
  
        });
  
        flushMicrotasks();
  
        expect(result).toBeFalse();
  
        expect(service.status())
          .toBe('error');
  
        expect(service.error()).toBe(
          'Unable to insert AdSense SDK script.'
        );
  
      }));
  
    });
  
  
    // ===========================================
    // 5. ADVERTISEMENT ELEMENT VALIDATION
    // ===========================================
  
    describe('Advertisement element validation', () => {
  
      it('should reject disconnected elements', async () => {
  
        const element = createAdElement();
  
        element.remove();
  
        expect(
          await service.initializeAd(
            element,
            'banner'
          )
        ).toBeFalse();
  
        expect(scriptAppendSpy)
          .not.toHaveBeenCalled();
  
      });
  
  
      it('should reject elements without the AdSense class', async () => {
  
        const element = createAdElement();
  
        element.classList.remove(
          'adsbygoogle'
        );
  
        expect(
          await service.initializeAd(
            element,
            'banner'
          )
        ).toBeFalse();
  
      });
  
  
      it('should reject elements that are not INS elements', async () => {
  
        const element =
          mockDocument.createElement('div');
  
        element.classList.add('adsbygoogle');
  
        element.setAttribute(
          'data-ad-client',
          publisherId
        );
  
        element.setAttribute(
          'data-ad-slot',
          slotId
        );
  
        mockDocument.body.appendChild(element);
  
        expect(
          await service.initializeAd(
            element,
            'banner'
          )
        ).toBeFalse();
  
      });
  
  
      it('should reject incorrect publisher IDs', async () => {
  
        const element = createAdElement();
  
        element.setAttribute(
          'data-ad-client',
          'invalid-publisher'
        );
  
        expect(
          await service.initializeAd(
            element,
            'banner'
          )
        ).toBeFalse();
  
      });
  
  
      it('should reject incorrect ad slot IDs', async () => {
  
        const element = createAdElement();
  
        element.setAttribute(
          'data-ad-slot',
          '9999999999'
        );
  
        expect(
          await service.initializeAd(
            element,
            'banner'
          )
        ).toBeFalse();
  
      });
  
  
      it('should reject elements without available width', async () => {

        const element = createAdElement();
      
        const boundingRectSpy =
          element.getBoundingClientRect as jasmine.Spy;
      
        boundingRectSpy.and.returnValue(
          new DOMRect(0, 0, 0, 250)
        );
      
        expect(
          await service.initializeAd(
            element,
            'banner'
          )
        ).toBeFalse();
      
      });
  
  
      it('should reject elements already processed by AdSense', async () => {
  
        const element = createAdElement();
  
        element.setAttribute(
          'data-adsbygoogle-status',
          'done'
        );
  
        expect(
          await service.initializeAd(
            element,
            'banner'
          )
        ).toBeFalse();
  
        expect(mockWindow.adsbygoogle.push)
          .not.toHaveBeenCalled();
  
      });
  
    });
  
  
    // ===========================================
    // 6. ADVERTISEMENT INITIALIZATION
    // ===========================================
  
    describe('Advertisement initialization', () => {
  
      it('should submit a valid advertisement request', fakeAsync(() => {
  
        const element = createAdElement();
  
        let result: boolean | undefined;
  
        service.initializeAd(
          element,
          'banner'
        ).then(value => {
  
          result = value;
  
        });
  
        completeSdkLoading();
  
        expect(result).toBeTrue();
  
        expect(mockWindow.adsbygoogle.push)
          .toHaveBeenCalledOnceWith({});
  
      }));
  
  
      it('should prevent duplicate concurrent advertisement requests', fakeAsync(() => {
  
        const element = createAdElement();
  
        service.initializeAd(
          element,
          'banner'
        );
  
        service.initializeAd(
          element,
          'banner'
        );
  
        service.initializeAd(
          element,
          'banner'
        );
  
        completeSdkLoading();
  
        expect(mockWindow.adsbygoogle.push)
          .toHaveBeenCalledTimes(1);
  
      }));
  
  
      it('should reject unsupported advertisement placements', async () => {
  
        const element = createAdElement();
  
        expect(
          await service.initializeAd(
            element,
            'rewarded'
          )
        ).toBeFalse();
  
        expect(
          await service.initializeAd(
            element,
            'anchor'
          )
        ).toBeFalse();
  
        expect(scriptAppendSpy)
          .not.toHaveBeenCalled();
  
      });
  
  
      it('should recheck placement eligibility after SDK loading', fakeAsync(() => {
  
        const element = createAdElement();
  
        let result: boolean | undefined;
  
        service.initializeAd(
          element,
          'banner'
        ).then(value => {
  
          result = value;
  
        });
  
        advertisementService
          .canDisplay.and.returnValue(false);
  
        completeSdkLoading();
  
        expect(result).toBeFalse();
  
        expect(mockWindow.adsbygoogle.push)
          .not.toHaveBeenCalled();
  
      }));
  
  
      it('should reject an element removed during SDK loading', fakeAsync(() => {
  
        const element = createAdElement();
  
        let result: boolean | undefined;
  
        service.initializeAd(
          element,
          'banner'
        ).then(value => {
  
          result = value;
  
        });
  
        element.remove();
  
        completeSdkLoading();
  
        expect(result).toBeFalse();
  
        expect(mockWindow.adsbygoogle.push)
          .not.toHaveBeenCalled();
  
      }));
  
    });
  
  
    // ===========================================
    // 7. ADVERTISEMENT STATUS
    // ===========================================
  
    describe('Advertisement status', () => {
  
      it('should return idle for a new element', () => {
  
        const element = createAdElement();
  
        expect(
          service.getAdStatus(element)
        ).toBe('idle');
  
      });
  
  
      it('should return displayed for a filled advertisement', () => {
  
        const element = createAdElement();
  
        element.setAttribute(
          'data-ad-status',
          'filled'
        );
  
        expect(
          service.getAdStatus(element)
        ).toBe('displayed');
  
      });
  
  
      it('should return no-fill for an unfilled advertisement', () => {
  
        const element = createAdElement();
  
        element.setAttribute(
          'data-ad-status',
          'unfilled'
        );
  
        expect(
          service.getAdStatus(element)
        ).toBe('no-fill');
  
      });
  
  
      it('should return loading after submitting an advertisement request', fakeAsync(() => {
  
        const element = createAdElement();
  
        service.initializeAd(
          element,
          'banner'
        );
  
        completeSdkLoading();
  
        expect(
          service.getAdStatus(element)
        ).toBe('loading');
  
      }));
  
    });
  
  });