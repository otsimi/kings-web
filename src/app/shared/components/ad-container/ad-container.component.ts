import {
  Component,
  ElementRef,
  DestroyRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild
} from '@angular/core';

import {
  isPlatformBrowser
} from '@angular/common';

import {
  AdvertisementService
} from '../../../core/services/advertisement.service';

import {
  AdSenseService
} from '../../../core/services/adsense.service';

import {
  AD_DIMENSIONS,
  AD_LABEL
} from '../../../core/services/constants/ad.config';

import type {
  AdStatus
} from '../../../core/services/models/advertisement.model';


// =============================================
// SUPPORTED DISPLAY PLACEMENTS
// =============================================

export type DisplayAdPlacement =
  | 'banner'
  | 'in-feed'
  | 'sidebar';


@Component({
  selector: 'app-ad-container',
  standalone: true,
  imports: [],
  templateUrl: './ad-container.component.html',
  styleUrl: './ad-container.component.scss'
})
export class AdContainerComponent {

  // ===========================================
  // DEPENDENCIES
  // ===========================================

  private readonly advertisementService =
    inject(AdvertisementService);

  private readonly adSenseService =
    inject(AdSenseService);

  private readonly destroyRef =
    inject(DestroyRef);

  private readonly platformId =
    inject(PLATFORM_ID);


  // ===========================================
  // INPUTS
  // ===========================================

  readonly placement =
    input.required<DisplayAdPlacement>();


  // ===========================================
  // VIEW REFERENCES
  // ===========================================

  private readonly adElement =
    viewChild<ElementRef<HTMLElement>>(
      'adElement'
    );


  // ===========================================
  // INTERNAL STATE
  // ===========================================

  private readonly statusState =
    signal<AdStatus>('idle');

  private destroyed = false;

  private requestVersion = 0;

  private resizeObserver:
    ResizeObserver | null = null;

  private mutationObserver:
    MutationObserver | null = null;

  private readonly attemptedElements =
    new WeakSet<HTMLElement>();


  // ===========================================
  // PUBLIC STATE
  // ===========================================

  readonly status =
    this.statusState.asReadonly();

  readonly label = AD_LABEL;

  readonly mode =
    this.advertisementService.mode;


  // ===========================================
  // VISIBILITY
  // ===========================================

  readonly canDisplay = computed(() => {

    return this.advertisementService.canDisplay(
      this.placement()
    );

  });

  readonly isPlaceholder = computed(() => {

    return (
      this.canDisplay() &&
      this.mode() === 'placeholder'
    );

  });

  readonly isLive = computed(() => {

    return (
      this.canDisplay() &&
      this.mode() === 'live'
    );

  });


  // ===========================================
  // ADSENSE CONFIGURATION
  // ===========================================

  readonly clientId = computed(() => {

    return this.advertisementService
      .getAdSenseClientId();

  });

  readonly slotId = computed(() => {

    return this.advertisementService.getAdSlot(
      this.placement()
    );

  });


  // ===========================================
  // ADVERTISEMENT DIMENSIONS
  // ===========================================

  readonly minHeight = computed(() => {

    switch (this.placement()) {

      case 'banner':
        return AD_DIMENSIONS.banner.minHeight;

      case 'in-feed':
        return AD_DIMENSIONS.inFeed.minHeight;

      case 'sidebar':
        return AD_DIMENSIONS.sidebar.minHeight;

    }

  });

  readonly maxWidth = computed(() => {

    return this.placement() === 'sidebar'
      ? AD_DIMENSIONS.sidebar.maxWidth
      : null;

  });


  // ===========================================
  // STATUS HELPERS
  // ===========================================

  readonly isLoading = computed(() =>
    this.status() === 'loading'
  );

  readonly isDisplayed = computed(() =>
    this.status() === 'displayed'
  );

  readonly hasError = computed(() =>
    this.status() === 'error'
  );

  readonly hasNoFill = computed(() =>
    this.status() === 'no-fill'
  );


  // ===========================================
  // CONSTRUCTOR
  // ===========================================

  constructor() {

    this.destroyRef.onDestroy(() => {

      this.destroyed = true;

      this.invalidateRequest();

      this.disconnectObservers();

    });

    this.observeAdvertisement();

  }


  // ===========================================
  // ADVERTISEMENT LIFECYCLE
  // ===========================================

  private observeAdvertisement(): void {

    effect(onCleanup => {

      const placement = this.placement();

      const canDisplay = this.canDisplay();

      const mode = this.mode();

      const element =
        this.adElement()?.nativeElement;

      this.invalidateRequest();

      this.disconnectObservers();

      const version = this.requestVersion;

      onCleanup(() => {

        this.invalidateRequest();

        this.disconnectObservers();

      });

      if (!canDisplay) {

        this.statusState.set('disabled');

        return;

      }

      if (mode === 'placeholder') {

        this.statusState.set('ready');

        return;

      }

      if (
        mode !== 'live' ||
        !isPlatformBrowser(this.platformId)
      ) {

        this.statusState.set('disabled');

        return;

      }

      if (!element) {

        this.statusState.set('idle');

        return;

      }

      this.statusState.set('loading');

      // Wait until the rendered element is available.

      queueMicrotask(() => {

        if (
          !this.isCurrentRequest(
            version,
            element,
            placement
          )
        ) {
          return;
        }

        this.prepareAdvertisement(
          element,
          placement,
          version
        );

      });

    }, {
      allowSignalWrites: true
    });

  }


  // ===========================================
  // PREPARE ADVERTISEMENT
  // ===========================================

  private prepareAdvertisement(
    element: HTMLElement,
    placement: DisplayAdPlacement,
    version: number
  ): void {

    if (
      !this.isCurrentRequest(
        version,
        element,
        placement
      )
    ) {
      return;
    }

    // Never submit an element more than once.

    if (this.attemptedElements.has(element)) {

      this.observeAdStatus(
        element,
        placement,
        version
      );

      return;

    }

    // AdSense requires available layout width.

    if (element.getBoundingClientRect().width <= 0) {

      this.observeAvailableWidth(
        element,
        placement,
        version
      );

      return;

    }

    void this.initializeAdvertisement(
      element,
      placement,
      version
    );

  }


  // ===========================================
  // OBSERVE AVAILABLE WIDTH
  // ===========================================

  private observeAvailableWidth(
    element: HTMLElement,
    placement: DisplayAdPlacement,
    version: number
  ): void {

    if (typeof ResizeObserver === 'undefined') {

      this.statusState.set('error');

      return;

    }

    this.resizeObserver?.disconnect();

    this.resizeObserver = new ResizeObserver(() => {

      if (
        !this.isCurrentRequest(
          version,
          element,
          placement
        )
      ) {
        return;
      }

      if (
        element.getBoundingClientRect().width <= 0
      ) {
        return;
      }

      this.resizeObserver?.disconnect();

      this.resizeObserver = null;

      void this.initializeAdvertisement(
        element,
        placement,
        version
      );

    });

    this.resizeObserver.observe(element);

  }


  // ===========================================
  // INITIALIZE ADVERTISEMENT
  // ===========================================

  private async initializeAdvertisement(
    element: HTMLElement,
    placement: DisplayAdPlacement,
    version: number
  ): Promise<void> {

    if (
      !this.isCurrentRequest(
        version,
        element,
        placement
      ) ||
      this.attemptedElements.has(element)
    ) {
      return;
    }

    this.attemptedElements.add(element);

    this.statusState.set('loading');

    try {

      const initialized =
        await this.adSenseService.initializeAd(
          element,
          placement
        );

      if (
        !this.isCurrentRequest(
          version,
          element,
          placement
        )
      ) {
        return;
      }

      if (!initialized) {

        this.statusState.set('error');

        return;

      }

      this.observeAdStatus(
        element,
        placement,
        version
      );

    } catch {

      if (
        this.isCurrentRequest(
          version,
          element,
          placement
        )
      ) {

        this.statusState.set('error');

      }

    }

  }


  // ===========================================
  // OBSERVE ADVERTISEMENT STATUS
  // ===========================================

  private observeAdStatus(
    element: HTMLElement,
    placement: DisplayAdPlacement,
    version: number
  ): void {

    this.mutationObserver?.disconnect();

    const updateStatus = (): void => {

      if (
        !this.isCurrentRequest(
          version,
          element,
          placement
        )
      ) {
        return;
      }

      const status =
        this.adSenseService.getAdStatus(element);

      this.statusState.set(status);

    };

    if (typeof MutationObserver !== 'undefined') {

      this.mutationObserver =
        new MutationObserver(updateStatus);

      this.mutationObserver.observe(element, {

        attributes: true,

        attributeFilter: [
          'data-ad-status',
          'data-adsbygoogle-status'
        ]

      });

    }

    updateStatus();

  }


  // ===========================================
  // REQUEST VALIDATION
  // ===========================================

  private isCurrentRequest(
    version: number,
    element: HTMLElement,
    placement: DisplayAdPlacement
  ): boolean {

    return (
      !this.destroyed &&
      version === this.requestVersion &&
      this.isLive() &&
      this.placement() === placement &&
      element.isConnected &&
      this.adElement()?.nativeElement === element
    );

  }


  // ===========================================
  // INVALIDATE PREVIOUS REQUEST
  // ===========================================

  private invalidateRequest(): void {

    this.requestVersion++;

  }


  // ===========================================
  // CLEANUP
  // ===========================================

  private disconnectObservers(): void {

    this.resizeObserver?.disconnect();

    this.resizeObserver = null;

    this.mutationObserver?.disconnect();

    this.mutationObserver = null;

  }

}