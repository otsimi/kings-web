
import {

  Injectable,
  PLATFORM_ID,
  DestroyRef,
  inject,
  signal,
  computed,
  effect

} from '@angular/core';

import {
  DOCUMENT,
  isPlatformBrowser
} from '@angular/common';

import { environment } from
  '../../../environments/environment';

import { AdvertisementService } from
  './advertisement.service';

import { SingleTipsAccessService } from
  './single-tips-access.service';

import {
  AD_SDK,
  REWARDED_AD_CONFIG
} from './constants/ad.config';

import type {
  AdStatus,
  RewardedAdResult
} from './models/advertisement.model';


// =============================================
// GOOGLE PUBLISHER TAG WINDOW
// =============================================

interface GptWindow extends Window {

  googletag?: typeof googletag;

}


// =============================================
// REWARDED ADVERTISEMENT SERVICE
// =============================================

@Injectable({
  providedIn: 'root'
})
export class RewardedAdService {

  private readonly document = inject(DOCUMENT);

  private readonly platformId = inject(PLATFORM_ID);

  private readonly destroyRef = inject(DestroyRef);

  private readonly advertisementService =
    inject(AdvertisementService);

  private readonly accessService =
    inject(SingleTipsAccessService);

  private readonly scriptId =
    'kings-gpt-sdk';

  private initializationPromise:
    Promise<boolean> | null = null;

  private cancelActiveRequest:
    (() => void) | null = null;

  private destroyed = false;


  // ===========================================
  // STATE
  // ===========================================

  private readonly statusState =
    signal<AdStatus>('idle');

  private readonly busyState =
    signal(false);

  private readonly errorState =
    signal<string | null>(null);

  readonly status =
    this.statusState.asReadonly();

  readonly busy =
    this.busyState.asReadonly();

  readonly error =
    this.errorState.asReadonly();

  readonly isAvailable = computed(() =>

    isPlatformBrowser(this.platformId) &&

    this.advertisementService.canDisplay('rewarded')

  );

  readonly isSimulation = computed(() =>

    !environment.production &&

    this.advertisementService.isRewardedPlaceholderMode() &&

    REWARDED_AD_CONFIG.developmentSimulationEnabled

  );


  // ===========================================
  // INITIALIZATION
  // ===========================================

  constructor() {

    effect(() => {

      const available = this.isAvailable();

      if (!available) {

        this.cancelActiveRequest?.();

      }

    }, {
      allowSignalWrites: true
    });

    this.destroyRef.onDestroy(() => {

      this.destroyed = true;

      this.cancelActiveRequest?.();

    });

  }


  private get browserWindow(): GptWindow | null {

    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }

    return this.document.defaultView as
      GptWindow | null;

  }


  // ===========================================
  // REQUEST REWARDED ADVERTISEMENT
  // ===========================================

  async showRewardedAd(): Promise<RewardedAdResult> {

    if (this.destroyed || !this.isAvailable()) {

      return {

        outcome: 'unavailable',

        rewardGranted: false,

        message: 'Rewarded advertisements are unavailable.'

      };

    }

    if (this.busy()) {

      return {

        outcome: 'cancelled',

        rewardGranted: false,

        message: 'An advertisement is already in progress.'

      };

    }

    this.busyState.set(true);

    this.statusState.set('loading');

    this.errorState.set(null);

    try {

      const result = this.isSimulation()

        ? await this.simulateReward()

        : await this.showLiveRewardedAd();

      if (result.rewardGranted) {

        this.statusState.set('ready');

      } else if (result.outcome === 'error') {

        this.statusState.set('error');

        this.errorState.set(
          result.message ?? 'Advertisement failed.'
        );

      } else if (result.outcome === 'unavailable') {

        this.statusState.set('no-fill');

      } else {

        this.statusState.set('idle');

      }

      return result;

    } catch {

      const message =
        'Unable to display the advertisement. Please try again.';

      this.statusState.set('error');

      this.errorState.set(message);

      return {

        outcome: 'error',

        rewardGranted: false,

        message

      };

    } finally {

      this.cancelActiveRequest = null;

      this.busyState.set(false);

    }

  }


  // ===========================================
  // DEVELOPMENT SIMULATION
  // ===========================================

  private simulateReward(): Promise<RewardedAdResult> {

    if (
      environment.production ||
      !this.isSimulation()
    ) {

      return Promise.resolve({

        outcome: 'unavailable',

        rewardGranted: false

      });

    }

    return new Promise(resolve => {

      const timer = setTimeout(() => {

        this.cancelActiveRequest = null;

        if (
          this.destroyed ||
          !this.isAvailable() ||
          !this.isSimulation()
        ) {

          resolve({

            outcome: 'cancelled',

            rewardGranted: false

          });

          return;

        }

        const granted =
          this.accessService.grantAccess('development');

        resolve({

          outcome: granted ? 'granted' : 'error',

          rewardGranted: granted,

          message: granted

            ? 'Development reward granted.'

            : 'Unable to grant access.'

        });

      }, REWARDED_AD_CONFIG.developmentSimulationDurationMs);

      this.cancelActiveRequest = () => {

        clearTimeout(timer);

        resolve({

          outcome: 'cancelled',

          rewardGranted: false

        });

      };

    });

  }


  // ===========================================
  // LIVE SDK ELIGIBILITY
  // ===========================================

  private canLoadSdk(): boolean {

    const browser = this.browserWindow;

    if (!browser) {
      return false;
    }

    const hostname =
      browser.location.hostname.toLowerCase();

    return (

      !this.destroyed &&

      environment.production &&

      this.advertisementService.isRewardedLiveMode() &&

      this.isAvailable() &&

      this.advertisementService.hasValidRewardedAdUnit() &&

      browser.location.protocol === 'https:' &&

      hostname !== 'localhost' &&

      hostname !== '127.0.0.1' &&

      hostname !== '0.0.0.0' &&

      hostname !== '[::1]' &&

      !hostname.endsWith('.localhost')

    );

  }


  // ===========================================
  // INITIALIZE GOOGLE PUBLISHER TAG
  // ===========================================

  private initializeSdk(): Promise<boolean> {

    if (!this.canLoadSdk()) {
      return Promise.resolve(false);
    }

    const browser = this.browserWindow;

    if (!browser) {
      return Promise.resolve(false);
    }

    if (browser.googletag?.apiReady) {
      return Promise.resolve(true);
    }

    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this.loadSdk(browser)

      .finally(() => {

        this.initializationPromise = null;

      });

    return this.initializationPromise;

  }


  // ===========================================
  // LOAD SDK
  // ===========================================

  private loadSdk(
    browser: GptWindow
  ): Promise<boolean> {

    return new Promise(resolve => {

      if (this.document.getElementById(this.scriptId)) {

        resolve(false);

        return;

      }

      const existingScript = Array.from(
        this.document.scripts
      ).some(script => {

        try {

          const source = new URL(script.src);

          const expected = new URL(AD_SDK.adManagerUrl);

          return (

            source.origin === expected.origin &&

            source.pathname === expected.pathname

          );

        } catch {

          return false;

        }

      });

      if (existingScript) {

        resolve(false);

        return;

      }

      const gpt = browser.googletag ??=

        { cmd: [] } as unknown as typeof googletag;

      const script = this.document.createElement('script');

      script.id = this.scriptId;

      script.src = AD_SDK.adManagerUrl;

      script.async = true;

      script.crossOrigin = 'anonymous';

      let settled = false;

      const finish = (success: boolean) => {

        if (settled) {
          return;
        }

        settled = true;

        clearTimeout(timer);

        script.onerror = null;

        if (!success) {

          script.remove();

        }

        resolve(success);

      };

      const timer = setTimeout(() => {

        finish(false);

      }, AD_SDK.scriptTimeoutMs);

      script.onerror = () => finish(false);

      gpt.cmd.push(() => {

        if (settled) {
          return;
        }

        finish(gpt.apiReady === true);

      });

      try {

        this.document.head.appendChild(script);

      } catch {

        finish(false);

      }

    });

  }


  // ===========================================
  // LIVE REWARDED ADVERTISEMENT
  // ===========================================

  private async showLiveRewardedAd():
    Promise<RewardedAdResult> {

    if (!this.canLoadSdk()) {

      return {

        outcome: 'unavailable',

        rewardGranted: false

      };

    }

    const initialized = await this.initializeSdk();

    if (!initialized || !this.canLoadSdk()) {

      return {

        outcome: 'unavailable',

        rewardGranted: false,

        message: 'Advertisement service is unavailable.'

      };

    }

    const gpt = this.browserWindow?.googletag;

    if (!gpt) {

      return {

        outcome: 'unavailable',

        rewardGranted: false

      };

    }

    return this.requestLiveReward(gpt);

  }


  // ===========================================
  // REQUEST LIVE REWARD
  // ===========================================

  private requestLiveReward(
    gpt: typeof googletag
  ): Promise<RewardedAdResult> {

    return new Promise(resolve => {

      let slot: googletag.Slot | null = null;

      let publisher: googletag.PubAdsService | null = null;

      let settled = false;

      let granted = false;

      let displayed = false;

      let timer: ReturnType<typeof setTimeout>;


      const cleanup = () => {

        clearTimeout(timer);

        if (publisher) {

          publisher.removeEventListener(
            'rewardedSlotReady',
            onReady
          );

          publisher.removeEventListener(
            'rewardedSlotGranted',
            onGranted
          );

          publisher.removeEventListener(
            'rewardedSlotClosed',
            onClosed
          );

          publisher.removeEventListener(
            'slotRenderEnded',
            onRenderEnded
          );

        }

        if (slot) {

          gpt.destroySlots([slot]);

          slot = null;

        }

      };


      const finish = (
        result: RewardedAdResult
      ) => {

        if (settled) {
          return;
        }

        settled = true;

        this.cancelActiveRequest = null;

        try {

          cleanup();

        } finally {

          resolve(result);

        }

      };


      const onReady = (
        event: googletag.events.RewardedSlotReadyEvent
      ) => {

        if (
          settled ||
          event.slot !== slot ||
          displayed
        ) {
          return;
        }

        if (!this.canLoadSdk()) {

          finish({

            outcome: 'cancelled',

            rewardGranted: false

          });

          return;

        }

        clearTimeout(timer);

        displayed = true;

        this.statusState.set('displayed');

        timer = setTimeout(() => {

          finish({

            outcome: granted ? 'granted' : 'error',

            rewardGranted: granted,

            message: 'Advertisement session timed out.'

          });

        }, REWARDED_AD_CONFIG.sessionTimeoutMs);

        try {

          event.makeRewardedVisible();

        } catch {

          finish({

            outcome: 'error',

            rewardGranted: false

          });

        }

      };


      const onGranted = (
        event: googletag.events.RewardedSlotGrantedEvent
      ) => {

        if (
          settled ||
          event.slot !== slot ||
          !displayed ||
          granted ||
          !this.canLoadSdk()
        ) {
          return;
        }

        granted =
          this.accessService.grantAccess('live');

      };


      const onClosed = (
        event: googletag.events.RewardedSlotClosedEvent
      ) => {

        if (settled || event.slot !== slot) {
          return;
        }

        finish({

          outcome: granted ? 'granted' : 'closed',

          rewardGranted: granted,

          message: granted

            ? 'Single Tips unlocked successfully.'

            : 'Advertisement closed without a reward.'

        });

      };


      const onRenderEnded = (
        event: googletag.events.SlotRenderEndedEvent
      ) => {

        if (
          settled ||
          event.slot !== slot ||
          displayed
        ) {
          return;
        }

        if (event.isEmpty) {

          finish({

            outcome: 'unavailable',

            rewardGranted: false,

            message: 'No advertisement is currently available.'

          });

        }

      };


      this.cancelActiveRequest = () => {

        finish({

          outcome: granted ? 'granted' : 'cancelled',

          rewardGranted: granted

        });

      };


      timer = setTimeout(() => {

        finish({

          outcome: 'unavailable',

          rewardGranted: false,

          message: 'Advertisement request timed out.'

        });

      }, REWARDED_AD_CONFIG.requestTimeoutMs);


      gpt.cmd.push(() => {

        if (settled) {
          return;
        }

        if (!this.canLoadSdk()) {

          finish({

            outcome: 'cancelled',

            rewardGranted: false

          });

          return;

        }

        try {

          slot = gpt.defineOutOfPageSlot(

            this.advertisementService.getRewardedAdUnit(),

            gpt.enums.OutOfPageFormat.REWARDED

          );

          if (!slot) {

            finish({

              outcome: 'unavailable',

              rewardGranted: false,

              message: 'Rewarded ads are unsupported on this device.'

            });

            return;

          }

          publisher = gpt.pubads();

          slot.addService(publisher);

          publisher.addEventListener(
            'rewardedSlotReady',
            onReady
          );

          publisher.addEventListener(
            'rewardedSlotGranted',
            onGranted
          );

          publisher.addEventListener(
            'rewardedSlotClosed',
            onClosed
          );

          publisher.addEventListener(
            'slotRenderEnded',
            onRenderEnded
          );

          gpt.enableServices();

          gpt.display(slot);

        } catch {

          finish({

            outcome: 'error',

            rewardGranted: false,

            message: 'Unable to initialize rewarded advertisement.'

          });

        }

      });

    });

  }


  // ===========================================
  // CANCEL ACTIVE ADVERTISEMENT
  // ===========================================

  cancel(): void {

    this.cancelActiveRequest?.();

  }

}
