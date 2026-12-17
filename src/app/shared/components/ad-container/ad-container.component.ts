import { Component, ElementRef, DestroyRef, PLATFORM_ID, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AdvertisementService } from '../../../core/services/advertisement.service';
import { AdSenseService } from '../../../core/services/adsense.service';
import { AD_DIMENSIONS, AD_LABEL, AD_LIFECYCLE } from '../../../core/services/constants/ad.config';
import type { AdStatus } from '../../../core/services/models/advertisement.model';

export type DisplayAdPlacement = 'banner' | 'in-feed' | 'sidebar';

interface AdElementState {
  phase: 'pending' | 'submitted' | 'failed';
  promise: Promise<boolean>;
  submittedAt: number | null;
  identity: string;
}

@Component({
  selector: 'app-ad-container',
  standalone: true,
  imports: [],
  templateUrl: './ad-container.component.html',
  styleUrl: './ad-container.component.scss'
})
export class AdContainerComponent {
  private readonly advertisementService = inject(AdvertisementService);
  private readonly adSenseService = inject(AdSenseService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly placement = input.required<DisplayAdPlacement>();
  private readonly adElement = viewChild<ElementRef<HTMLElement>>('adElement');
  private readonly statusState = signal<AdStatus>('idle');
  private destroyed = false;
  private requestVersion = 0;
  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;
  private widthTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private fillTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private readonly widthWaitStartedAt = new WeakMap<HTMLElement, number>();
  private readonly widthFailedElements = new WeakSet<HTMLElement>();
  private readonly elementStates = new WeakMap<HTMLElement, AdElementState>();

  readonly status = this.statusState.asReadonly();
  readonly label = AD_LABEL;
  readonly mode = this.advertisementService.mode;
  readonly canDisplay = computed(() => this.advertisementService.canDisplay(this.placement()));
  readonly canRender = computed(() => this.advertisementService.canRender(this.placement()));
  readonly isPlaceholder = computed(() => this.canRender() && this.mode() === 'placeholder');
  readonly isLive = computed(() => this.canRender() && this.mode() === 'live');
  readonly clientId = computed(() => this.advertisementService.getAdSenseClientId());
  readonly slotId = computed(() => this.advertisementService.getAdSlot(this.placement()));
  readonly adIdentity = computed(() => [this.placement(), this.clientId(), this.slotId()].join(':'));
  readonly liveAdKeys = computed(() => this.isLive() ? [this.adIdentity()] : []);

  readonly minHeight = computed(() => {
    switch (this.placement()) {
      case 'banner': return AD_DIMENSIONS.banner.minHeight;
      case 'in-feed': return AD_DIMENSIONS.inFeed.minHeight;
      case 'sidebar': return AD_DIMENSIONS.sidebar.minHeight;
    }
  });
  readonly mobileMinHeight = computed(() => this.placement() === 'banner' ? AD_DIMENSIONS.banner.mobileMinHeight : this.minHeight());
  readonly maxWidth = computed(() => this.placement() === 'sidebar' ? AD_DIMENSIONS.sidebar.maxWidth : null);
  readonly isLoading = computed(() => this.status() === 'loading');
  readonly isDisplayed = computed(() => this.status() === 'displayed');
  readonly hasError = computed(() => this.status() === 'error');
  readonly hasNoFill = computed(() => this.status() === 'no-fill');
  readonly hasTimedOut = computed(() => this.status() === 'timeout');

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.requestVersion++;
      this.disconnectObservers();
    });
    effect(onCleanup => {
      const placement = this.placement();
      const render = this.canRender();
      const display = this.canDisplay();
      const mode = this.mode();
      const identity = this.adIdentity();
      const element = this.adElement()?.nativeElement;
      const version = ++this.requestVersion;
      this.disconnectObservers();
      onCleanup(() => {
        this.requestVersion++;
        this.disconnectObservers();
      });
      if (!render) { this.statusState.set('disabled'); return; }
      if (mode === 'placeholder') { this.statusState.set('ready'); return; }
      if (mode !== 'live' || !isPlatformBrowser(this.platformId)) {
        this.statusState.set('disabled'); return;
      }
      if (!element) { this.statusState.set('idle'); return; }
      if (!display) return;
      queueMicrotask(() => this.prepareAdvertisement(element, placement, identity, version));
    }, { allowSignalWrites: true });
  }

  private prepareAdvertisement(element: HTMLElement, placement: DisplayAdPlacement, identity: string, version: number): void {
    if (!this.isCurrentRequest(version, element, placement, identity)) return;
    if (this.widthFailedElements.has(element)) { this.statusState.set('error'); return; }
    const state = this.elementStates.get(element);
    if (state) {
      if (state.identity !== identity || state.phase === 'failed') { this.statusState.set('error'); return; }
      if (state.phase === 'submitted') { this.observeAdStatus(element, placement, identity, version); return; }
      this.statusState.set('loading');
      void this.awaitInitialization(state, element, placement, identity, version);
      return;
    }
    // Reset stale error/no-fill styling before measuring a new element.
    this.statusState.set('loading');
    if (element.getBoundingClientRect().width <= 0) {
      this.observeAvailableWidth(element, placement, identity, version);
      return;
    }
    this.clearWidthTimeout();
    this.widthWaitStartedAt.delete(element);
    this.initializeAdvertisement(element, placement, identity, version);
  }

  private observeAvailableWidth(element: HTMLElement, placement: DisplayAdPlacement, identity: string, version: number): void {
    if (typeof ResizeObserver === 'undefined') {
      this.widthFailedElements.add(element);
      this.statusState.set('error'); return;
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.clearWidthTimeout();
    const startedAt = this.widthWaitStartedAt.get(element) ?? performance.now();
    this.widthWaitStartedAt.set(element, startedAt);
    const remaining = Math.max(0, AD_LIFECYCLE.availableWidthTimeoutMs - (performance.now() - startedAt));
    const expire = () => {
      if (!this.isCurrentRequest(version, element, placement, identity)) return;
      this.clearWidthTimeout();
      this.resizeObserver?.disconnect();
      this.resizeObserver = null;
      this.widthWaitStartedAt.delete(element);
      this.widthFailedElements.add(element);
      this.statusState.set('error');
    };
    if (remaining <= 0) { expire(); return; }
    const observer = new ResizeObserver(() => {
      if (this.resizeObserver !== observer || !this.isCurrentRequest(version, element, placement, identity)) return;
      if (element.getBoundingClientRect().width <= 0) return;
      observer.disconnect();
      this.resizeObserver = null;
      this.clearWidthTimeout();
      this.widthWaitStartedAt.delete(element);
      this.initializeAdvertisement(element, placement, identity, version);
    });
    this.resizeObserver = observer;
    observer.observe(element);
    this.widthTimeoutId = setTimeout(expire, remaining);
  }

  private initializeAdvertisement(element: HTMLElement, placement: DisplayAdPlacement, identity: string, version: number): void {
    if (!this.isCurrentRequest(version, element, placement, identity) || this.elementStates.has(element)) return;
    this.statusState.set('loading');
    const state: AdElementState = { identity, phase: 'pending', promise: Promise.resolve(false), submittedAt: null };
    this.elementStates.set(element, state);
    state.promise = Promise.resolve().then(() => {
      if (!this.isCurrentRequest(version, element, placement, identity)) {
        if (this.elementStates.get(element) === state) this.elementStates.delete(element);
        return false;
      }
      return this.adSenseService.initializeAd(element, placement);
    }).then(initialized => {
      state.phase = initialized ? 'submitted' : 'failed';
      state.submittedAt = initialized ? performance.now() : null;
      return initialized;
    }).catch(() => {
      state.phase = 'failed';
      return false;
    });
    void this.awaitInitialization(state, element, placement, identity, version);
  }

  private async awaitInitialization(state: AdElementState, element: HTMLElement, placement: DisplayAdPlacement, identity: string, version: number): Promise<void> {
    const initialized = await state.promise;
    if (!this.isCurrentRequest(version, element, placement, identity)) return;
    if (this.elementStates.get(element) !== state) {
      this.prepareAdvertisement(element, placement, identity, version); return;
    }
    if (!initialized) { this.statusState.set('error'); return; }
    this.observeAdStatus(element, placement, identity, version);
  }

  private observeAdStatus(element: HTMLElement, placement: DisplayAdPlacement, identity: string, version: number): void {
    this.mutationObserver?.disconnect();
    this.mutationObserver = null;
    this.clearFillTimeout();
    const updateStatus = () => {
      if (!this.isCurrentRequest(version, element, placement, identity)) return;
      this.clearFillTimeout();
      const status = this.adSenseService.getAdStatus(element);
      if (status === 'displayed' || status === 'no-fill' || status === 'error') {
        this.statusState.set(status); return;
      }
      const submittedAt = this.elementStates.get(element)?.submittedAt;
      if (submittedAt == null) { this.statusState.set(status); return; }
      const remaining = Math.max(0, AD_LIFECYCLE.fillTimeoutMs - (performance.now() - submittedAt));
      if (remaining <= 0) { this.statusState.set('timeout'); return; }
      this.statusState.set('loading');
      this.fillTimeoutId = setTimeout(() => {
        this.fillTimeoutId = null;
        if (!this.isCurrentRequest(version, element, placement, identity)) return;
        const latest = this.adSenseService.getAdStatus(element);
        this.statusState.set(latest === 'displayed' || latest === 'no-fill' || latest === 'error' ? latest : 'timeout');
      }, remaining);
    };
    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => {
        if (this.mutationObserver === observer) updateStatus();
      });
      this.mutationObserver = observer;
      observer.observe(element, { attributes: true, attributeFilter: ['data-ad-status', 'data-adsbygoogle-status'] });
    }
    updateStatus();
  }

  private isCurrentRequest(version: number, element: HTMLElement, placement: DisplayAdPlacement, identity: string): boolean {
    return !this.destroyed && version === this.requestVersion && this.isLive() && this.canDisplay() &&
      this.placement() === placement && this.adIdentity() === identity && element.isConnected &&
      this.adElement()?.nativeElement === element && element.getAttribute('data-ad-client') === this.clientId() &&
      element.getAttribute('data-ad-slot') === this.slotId();
  }

  private clearWidthTimeout(): void {
    if (this.widthTimeoutId !== null) { clearTimeout(this.widthTimeoutId); this.widthTimeoutId = null; }
  }
  private clearFillTimeout(): void {
    if (this.fillTimeoutId !== null) { clearTimeout(this.fillTimeoutId); this.fillTimeoutId = null; }
  }
  private disconnectObservers(): void {
    this.clearWidthTimeout();
    this.clearFillTimeout();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.mutationObserver?.disconnect();
    this.mutationObserver = null;
  }
}
