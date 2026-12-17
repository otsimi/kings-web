import {
  Injectable,
  inject,
  signal,
  computed,
  PLATFORM_ID
} from '@angular/core';

import {
  DOCUMENT,
  isPlatformBrowser
} from '@angular/common';

import {
  AdvertisementService
} from './advertisement.service';

import {
  AD_SDK
} from './constants/ad.config';

import type {
  AdPlacement,
  AdStatus
} from './models/advertisement.model';

import {
  environment
} from '../../../environments/environment';


// =============================================
// ADSENSE WINDOW INTERFACE
// =============================================

interface AdSenseQueue {

  push(value: Record<string, never>): unknown;

}

interface AdSenseWindow extends Window {

  adsbygoogle?: AdSenseQueue;

}


// =============================================
// ADSENSE SERVICE
// =============================================

@Injectable({
  providedIn: 'root'
})
export class AdSenseService {

  // ===========================================
  // DEPENDENCIES
  // ===========================================

  private readonly document = inject(DOCUMENT);

  private readonly platformId = inject(PLATFORM_ID);

  private readonly advertisementService =
    inject(AdvertisementService);


  // ===========================================
  // SDK CONFIGURATION
  // ===========================================

  private readonly scriptId =
    'kings-adsense-sdk';

  private readonly scriptTimeoutMs =
    AD_SDK.scriptTimeoutMs;


  // ===========================================
  // INTERNAL STATE
  // ===========================================

  private readonly statusState =
    signal<AdStatus>('idle');

  private readonly errorState =
    signal<string | null>(null);

  private initializationPromise:
    Promise<boolean> | null = null;

  private sdkLoaded = false;

  // ===========================================
// ADVERTISEMENT ELEMENT STATE
// ===========================================

private readonly elementStates = new WeakMap<
  HTMLElement,
  {
    placement: AdPlacement;
    clientId: string;
    slotId: string;
    status: 'submitting' | 'submitted' | 'failed';
  }
>();


  // ===========================================
  // PUBLIC STATE
  // ===========================================

  readonly status =
    this.statusState.asReadonly();

  readonly error =
    this.errorState.asReadonly();

  readonly isReady = computed(() =>
    this.status() === 'ready'
  );

  readonly isLoading = computed(() =>
    this.status() === 'loading'
  );

  readonly hasError = computed(() =>
    this.status() === 'error'
  );


  // ===========================================
  // BROWSER VALIDATION
  // ===========================================

  private get browserWindow(): AdSenseWindow | null {

    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
  
    return this.document.defaultView as AdSenseWindow | null;
  
  }


  // ===========================================
  // LIVE ADVERTISING ELIGIBILITY
  // ===========================================

  canLoadSdk(): boolean {

    const browser = this.browserWindow;

    if (!browser) {
      return false;
    }

    if (!environment.production) {
      return false;
    }

    if (
      !this.advertisementService.isLiveMode() ||
      !this.advertisementService.adsEnabled()
    ) {
      return false;
    }

    if (
      !this.advertisementService.hasValidPublisherId()
    ) {
      return false;
    }

    if (
      !this.advertisementService.bannerEnabled() &&
      !this.advertisementService.inFeedEnabled() &&
      !this.advertisementService.sidebarEnabled()
    ) {
      return false;
    }

    const hostname =
      browser.location.hostname.toLowerCase();

    const localHosts = [
      'localhost',
      '127.0.0.1',
      '0.0.0.0',
      '::1',
      '[::1]'
    ];

    if (
      localHosts.includes(hostname) ||
      hostname.endsWith('.localhost')
    ) {
      return false;
    }

    return browser.location.protocol === 'https:';

  }


  // ===========================================
  // SDK INITIALIZATION
  // ===========================================

  initialize(): Promise<boolean> {

    if (!this.canLoadSdk()) {

      this.statusState.set('disabled');

      this.errorState.set(null);

      return Promise.resolve(false);

    }

    if (this.sdkLoaded) {

      this.statusState.set('ready');

      return Promise.resolve(true);

    }

    // Concurrent callers share one request.

    if (this.initializationPromise) {

      return this.initializationPromise;

    }

    this.statusState.set('loading');

    this.errorState.set(null);

    const request = this.loadScript()

      .then(() => {

        this.sdkLoaded = true;

        if (!this.canLoadSdk()) {

          this.statusState.set('disabled');

          return false;

        }

        this.statusState.set('ready');

        return true;

      })

      .catch((error: unknown) => {

        this.sdkLoaded = false;

        this.statusState.set('error');

        this.errorState.set(
          error instanceof Error
            ? error.message
            : 'Unable to load Google AdSense.'
        );

        return false;

      })

      .finally(() => {

        this.initializationPromise = null;

      });

    this.initializationPromise = request;

    return request;

  }


  // ===========================================
  // LOAD GOOGLE ADSENSE SCRIPT
  // ===========================================

  private loadScript(): Promise<void> {

    return new Promise<void>(
      (resolve, reject) => {

        const clientId =
          this.advertisementService
            .getAdSenseClientId();

        if (!clientId) {

          reject(
            new Error('Invalid AdSense publisher ID.')
          );

          return;

        }

        const scriptUrl =
          `${AD_SDK.adsenseUrl}?client=${clientId}`;

        const existingScript =
          this.document.getElementById(
            this.scriptId
          );

        const otherSdkScript = Array.from(
          this.document.scripts
        ).find(script => {

          try {

            const url = new URL(script.src);

            const sdk = new URL(
              AD_SDK.adsenseUrl
            );

            return (
              url.origin === sdk.origin &&
              url.pathname === sdk.pathname
            );

          } catch {

            return false;

          }

        });

        // This service must be the sole SDK loader.

        if (existingScript || otherSdkScript) {

          reject(
            new Error(
              'An existing AdSense SDK script was detected.'
            )
          );

          return;

        }

        const script =
          this.document.createElement('script');

        script.id = this.scriptId;

        script.src = scriptUrl;

        script.async = true;

        script.crossOrigin = 'anonymous';

        let settled = false;

        const cleanup = (): void => {

          clearTimeout(timeout);

          script.onload = null;

          script.onerror = null;

        };

        const fail = (message: string): void => {

          if (settled) {
            return;
          }

          settled = true;

          cleanup();

          script.remove();

          reject(new Error(message));

        };

        const timeout = setTimeout(() => {

          fail('Google AdSense SDK loading timed out.');

        }, this.scriptTimeoutMs);

        script.onload = () => {

          if (settled) {
            return;
          }

          settled = true;

          cleanup();

          resolve();

        };

        script.onerror = () => {

          fail('Failed to load Google AdSense SDK.');

        };

        try {

          this.document.head.appendChild(script);

        } catch {

          fail('Unable to insert AdSense SDK script.');

        }

      }
    );

  }


  // ===========================================
  // DISPLAY ADVERTISEMENT
  // ===========================================
async initializeAd(
  element: HTMLElement,
  placement: AdPlacement
): Promise<boolean> {

  // -----------------------------------------
  // VALIDATE SUPPORTED PLACEMENT
  // -----------------------------------------

  if (
    placement !== 'banner' &&
    placement !== 'in-feed' &&
    placement !== 'sidebar'
  ) {
    return false;
  }


  // -----------------------------------------
  // VALIDATE ADVERTISEMENT ELIGIBILITY
  // -----------------------------------------

  if (
    !this.canLoadSdk() ||
    !this.advertisementService.canDisplay(
      placement
    )
  ) {
    return false;
  }


  // -----------------------------------------
  // VALIDATE ELEMENT CONFIGURATION
  // -----------------------------------------

  const clientId =
    this.advertisementService
      .getAdSenseClientId();

  const slotId =
    this.advertisementService
      .getAdSlot(placement);

  if (
    !element ||
    !element.isConnected ||
    element.ownerDocument !== this.document ||
    element.tagName !== 'INS' ||
    !element.classList.contains('adsbygoogle') ||
    !clientId ||
    !slotId ||
    element.getAttribute('data-ad-client') !== clientId ||
    element.getAttribute('data-ad-slot') !== slotId
  ) {
    return false;
  }


  // -----------------------------------------
  // CHECK EXISTING ELEMENT STATE
  // -----------------------------------------

  const existingState =
    this.elementStates.get(element);

  if (existingState) {

    return (
      existingState.status === 'submitted' &&
      existingState.placement === placement &&
      existingState.clientId === clientId &&
      existingState.slotId === slotId
    );

  }


  // -----------------------------------------
  // VALIDATE NEW ELEMENT
  // -----------------------------------------

  if (
    !this.isValidAdElement(
      element,
      placement
    )
  ) {
    return false;
  }


  // -----------------------------------------
  // INITIALIZE GOOGLE ADSENSE SDK
  // -----------------------------------------

  const ready = await this.initialize();

  if (!ready) {
    return false;
  }


  // -----------------------------------------
  // RECHECK AFTER ASYNCHRONOUS INITIALIZATION
  // -----------------------------------------

  if (
    !this.canLoadSdk() ||
    !this.advertisementService.canDisplay(
      placement
    )
  ) {
    return false;
  }

  if (
    !element.isConnected ||
    element.ownerDocument !== this.document ||
    this.advertisementService
      .getAdSenseClientId() !== clientId ||
    this.advertisementService
      .getAdSlot(placement) !== slotId ||
    element.getAttribute('data-ad-client') !== clientId ||
    element.getAttribute('data-ad-slot') !== slotId
  ) {
    return false;
  }


  // -----------------------------------------
  // PREVENT CONCURRENT DUPLICATE SUBMISSIONS
  // -----------------------------------------

  const latestState =
    this.elementStates.get(element);

  if (latestState) {

    return (
      latestState.status === 'submitted' &&
      latestState.placement === placement &&
      latestState.clientId === clientId &&
      latestState.slotId === slotId
    );

  }

  if (
    !this.isValidAdElement(
      element,
      placement
    )
  ) {
    return false;
  }


  // -----------------------------------------
  // VALIDATE BROWSER ENVIRONMENT
  // -----------------------------------------

  const browser = this.browserWindow;

  if (!browser) {
    return false;
  }


  // -----------------------------------------
  // REGISTER SUBMISSION ATTEMPT
  // -----------------------------------------

  this.elementStates.set(element, {

    placement,

    clientId,

    slotId,

    status: 'submitting'

  });


  // -----------------------------------------
  // SUBMIT ADVERTISEMENT
  // -----------------------------------------

  try {

    browser.adsbygoogle =
      browser.adsbygoogle || [];

    browser.adsbygoogle.push({});

    this.elementStates.set(element, {

      placement,

      clientId,

      slotId,

      status: 'submitted'

    });

    return true;

  } catch (error: unknown) {

    // SDK processing may be uncertain.
    // Never automatically resubmit this element.

    this.elementStates.set(element, {

      placement,

      clientId,

      slotId,

      status: 'failed'

    });

    this.errorState.set(

      error instanceof Error

        ? error.message

        : 'Advertisement initialization failed.'

    );

    return false;

  }

}


  // ===========================================
  // ADVERTISEMENT ELEMENT VALIDATION
  // ===========================================

  private isValidAdElement(
    element: HTMLElement,
    placement: AdPlacement
  ): boolean {

    if (
      !element ||
      !element.isConnected ||
      element.ownerDocument !== this.document
    ) {
      return false;
    }

    if (
      element.tagName !== 'INS' ||
      !element.classList.contains('adsbygoogle')
    ) {
      return false;
    }

    const expectedClient =
      this.advertisementService
        .getAdSenseClientId();

    const expectedSlot =
      this.advertisementService
        .getAdSlot(placement);

    if (!expectedClient || !expectedSlot) {
      return false;
    }

    if (
      element.getAttribute('data-ad-client') !==
        expectedClient ||
      element.getAttribute('data-ad-slot') !==
        expectedSlot
    ) {
      return false;
    }

    if (element.getBoundingClientRect().width <= 0) {
      return false;
    }

    if (
      element.hasAttribute('data-adsbygoogle-status')
    ) {
      return false;
    }

    return true;

  }


  // ===========================================
  // ADVERTISEMENT STATUS
  // ===========================================

  // ===========================================
// ADVERTISEMENT STATUS
// ===========================================

getAdStatus(
  element: HTMLElement
): AdStatus {

  const state =
    this.elementStates.get(element);

  if (state?.status === 'failed') {

    return 'error';

  }

  const status =
    element.getAttribute('data-ad-status');

  if (status === 'filled') {

    return 'displayed';

  }

  if (status === 'unfilled') {

    return 'no-fill';

  }

  if (
    state?.status === 'submitting' ||
    state?.status === 'submitted'
  ) {

    return 'loading';

  }

  return 'idle';

}


  // ===========================================
  // SDK RETRY
  // ===========================================

  retryInitialization(): Promise<boolean> {

    return this.initialize();

  }

}