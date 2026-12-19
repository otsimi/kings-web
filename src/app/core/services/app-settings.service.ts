import {

  Injectable,
  PLATFORM_ID,
  DestroyRef,
  inject,
  signal,
  computed

} from '@angular/core';

import {
  isPlatformBrowser
} from '@angular/common';

import {

  doc,
  onSnapshot,
  Unsubscribe,
  DocumentData

} from 'firebase/firestore';

import {
  FirebaseService
} from './firebase.service';

import {

  APP_SETTINGS_PATH,
  DEFAULT_APP_SETTINGS

} from './constants/app-settings.config';

import type {

  AppSettings,
  AppSettingsSnapshot

} from './models/app-settings.model';

import {
  environment
} from '../../../environments/environment';


// =============================================
// APPLICATION SETTINGS SERVICE
// =============================================

@Injectable({
  providedIn: 'root'
})
export class AppSettingsService {

  private readonly firebaseService =
    inject(FirebaseService);

  private readonly platformId =
    inject(PLATFORM_ID);

  private readonly destroyRef =
    inject(DestroyRef);

  private unsubscribe: Unsubscribe | null = null;

  private destroyed = false;

  private listenerVersion = 0;


  // ===========================================
  // SETTINGS STATE
  // ===========================================

  private readonly snapshotState =
    signal<AppSettingsSnapshot>({

      settings: DEFAULT_APP_SETTINGS,

      status: 'idle',

      error: null

    });

  private readonly serverConfirmedState =
    signal(false);


  // ===========================================
  // PUBLIC STATE
  // ===========================================

  readonly snapshot =
    this.snapshotState.asReadonly();

  readonly settings = computed(() =>
    this.snapshot().settings
  );

  readonly status = computed(() =>
    this.snapshot().status
  );

  readonly error = computed(() =>
    this.snapshot().error
  );

  readonly loading = computed(() =>
    this.status() === 'loading'
  );

  readonly isReady = computed(() =>
    this.status() === 'ready'
  );

  readonly serverConfirmed =
    this.serverConfirmedState.asReadonly();

  readonly isServerReady = computed(() =>

    this.isReady() &&
    this.serverConfirmed()

  );


  // ===========================================
  // MAINTENANCE SETTINGS
  // ===========================================

  readonly maintenanceMode = computed(() =>

    this.settings().maintenanceMode ||

    this.settings().webMaintenanceMode

  );

  readonly maintenanceMessage = computed(() =>

    this.settings().maintenanceMessage

  );


  // ===========================================
  // VIP SETTINGS
  // ===========================================

  readonly vipEnabled = computed(() =>

    this.settings().vipEnabled

  );

  readonly vipPurchasesEnabled = computed(() =>

    this.isServerReady() &&

    this.vipEnabled() &&

    !this.maintenanceMode()

  );


  // ===========================================
  // WEB ADVERTISEMENT SETTINGS
  // ===========================================

  readonly adsEnabled = computed(() =>

    this.settings().webAdsEnabled &&

    !this.maintenanceMode()

  );

  readonly bannerAdsEnabled = computed(() =>

    this.adsEnabled() &&

    this.settings().bannerAdsEnabled &&

    this.settings().webBannerAdsEnabled

  );

  readonly inFeedAdsEnabled = computed(() =>

    this.adsEnabled() &&

    this.settings().webInFeedAdsEnabled

  );

  readonly sidebarAdsEnabled = computed(() =>

    this.adsEnabled() &&

    this.settings().webSidebarAdsEnabled

  );

  readonly rewardedAdsEnabled = computed(() =>

    this.adsEnabled() &&

    this.settings().rewardedAdsEnabled &&

    this.settings().webRewardedAdsEnabled

  );


  // ===========================================
  // SINGLE TIPS SETTINGS
  // ===========================================

  readonly singleTipsFreeAccess = computed(() =>

    this.settings().webSingleTipsFreeAccess

  );


  // ===========================================
  // SUPPORT SETTINGS
  // ===========================================

  readonly supportEmail = computed(() =>

    this.settings().supportEmail

  );


  // ===========================================
  // INITIALIZATION
  // ===========================================

  constructor() {

    this.destroyRef.onDestroy(() => {

      this.destroyed = true;

      this.stopListening();

    });

    if (isPlatformBrowser(this.platformId)) {

      this.startListening();

    }

  }


  // ===========================================
  // START FIRESTORE LISTENER
  // ===========================================

  startListening(): void {

    if (

      this.destroyed ||

      !isPlatformBrowser(this.platformId) ||

      this.unsubscribe

    ) {

      return;

    }

    const version = ++this.listenerVersion;

    this.serverConfirmedState.set(false);

    this.snapshotState.update(snapshot => ({

      ...snapshot,

      status: 'loading',

      error: null

    }));

    try {

      const settingsRef = doc(

        this.firebaseService.firestore,

        APP_SETTINGS_PATH.collection,

        APP_SETTINGS_PATH.document

      );

      this.unsubscribe = onSnapshot(

        settingsRef,

        {
          includeMetadataChanges: true
        },

        snapshot => {

          if (!this.isCurrentListener(version)) {

            return;

          }

          this.serverConfirmedState.set(

            !snapshot.metadata.fromCache &&

            !snapshot.metadata.hasPendingWrites

          );

          if (!snapshot.exists()) {

            this.snapshotState.set({

              settings: DEFAULT_APP_SETTINGS,

              status: snapshot.metadata.fromCache
                ? 'loading'
                : 'missing',

              error: null

            });

            return;

          }

          const settings = this.normalizeSettings(
            snapshot.data()
          );

          this.snapshotState.set({

            settings,

            status: 'ready',

            error: null

          });

          if (!environment.production) {

            console.log(
              '[AppSettings] Settings synchronized',
              {
                fromCache: snapshot.metadata.fromCache
              }
            );
          
          }

        },

        error => {

          if (!this.isCurrentListener(version)) {

            return;

          }

          this.handleListenerError(error);

        }

      );

    } catch (error) {

      this.handleListenerError(error);

    }

  }


  // ===========================================
  // STOP FIRESTORE LISTENER
  // ===========================================

  stopListening(): void {

    this.listenerVersion++;

    this.serverConfirmedState.set(false);

    const unsubscribe = this.unsubscribe;

    this.unsubscribe = null;

    unsubscribe?.();

  }


  // ===========================================
  // RETRY SYNCHRONIZATION
  // ===========================================

  retry(): void {

    if (this.destroyed) {

      return;

    }

    this.stopListening();

    this.startListening();

  }


  // ===========================================
  // LISTENER VALIDATION
  // ===========================================

  private isCurrentListener(
    version: number
  ): boolean {

    return (

      !this.destroyed &&

      version === this.listenerVersion

    );

  }


  // ===========================================
  // ERROR HANDLING
  // ===========================================

  private handleListenerError(
    error: unknown
  ): void {

    if (!environment.production) {

      console.error(
        '[AppSettings] Synchronization failed',
        error
      );
    
    } else {
    
      console.error(
        '[AppSettings] Synchronization failed.'
      );
    
    }

    this.stopListening();

    // Retain the last known settings.

    this.snapshotState.update(snapshot => ({

      ...snapshot,

      status: 'error',

      error: 'Unable to synchronize application settings.'

    }));

  }


  // ===========================================
  // NORMALIZE FIRESTORE SETTINGS
  // ===========================================

  private normalizeSettings(
    data: DocumentData
  ): AppSettings {

    const defaults = DEFAULT_APP_SETTINGS;

    return {

      maintenanceMode: this.readBoolean(

        data['maintenanceMode'],

        defaults.maintenanceMode

      ),

      maintenanceMessage: this.readString(

        data['maintenanceMessage'],

        defaults.maintenanceMessage,

        500

      ),

      vipEnabled: this.readBoolean(

        data['vipEnabled'],

        defaults.vipEnabled

      ),

      rewardedAdsEnabled: this.readBoolean(

        data['rewardedAdsEnabled'],

        defaults.rewardedAdsEnabled

      ),

      bannerAdsEnabled: this.readBoolean(

        data['bannerAdsEnabled'],

        defaults.bannerAdsEnabled

      ),

      interstitialAdsEnabled: this.readBoolean(

        data['interstitialAdsEnabled'],

        defaults.interstitialAdsEnabled

      ),

      forceUpdate: this.readBoolean(

        data['forceUpdate'],

        defaults.forceUpdate

      ),

      minimumVersionCode: this.readInteger(

        data['minimumVersionCode'],

        defaults.minimumVersionCode,

        1,

        2100000000

      ),

      supportEmail: this.readEmail(

        data['supportEmail'],

        defaults.supportEmail

      ),


      // WEB SETTINGS

      webMaintenanceMode: this.readBoolean(

        data['webMaintenanceMode'],

        defaults.webMaintenanceMode

      ),

      webAdsEnabled: this.readBoolean(

        data['webAdsEnabled'],

        defaults.webAdsEnabled

      ),

      webBannerAdsEnabled: this.readBoolean(

        data['webBannerAdsEnabled'],

        defaults.webBannerAdsEnabled

      ),

      webInFeedAdsEnabled: this.readBoolean(

        data['webInFeedAdsEnabled'],

        defaults.webInFeedAdsEnabled

      ),

      webSidebarAdsEnabled: this.readBoolean(

        data['webSidebarAdsEnabled'],

        defaults.webSidebarAdsEnabled

      ),

      webRewardedAdsEnabled: this.readBoolean(

        data['webRewardedAdsEnabled'],

        defaults.webRewardedAdsEnabled

      ),

      webSingleTipsFreeAccess: this.readBoolean(

        data['webSingleTipsFreeAccess'],

        defaults.webSingleTipsFreeAccess

      )

    };

  }


  // ===========================================
  // FIELD VALIDATION
  // ===========================================

  private readBoolean(

    value: unknown,

    fallback: boolean

  ): boolean {

    return typeof value === 'boolean'

      ? value

      : fallback;

  }


  private readString(

    value: unknown,

    fallback: string,

    maximumLength: number

  ): string {

    if (typeof value !== 'string') {

      return fallback;

    }

    const normalized = value.trim();

    if (

      normalized.length === 0 ||

      normalized.length > maximumLength

    ) {

      return fallback;

    }

    return normalized;

  }


  private readInteger(

    value: unknown,

    fallback: number,

    minimum: number,

    maximum: number

  ): number {

    if (

      typeof value !== 'number' ||

      !Number.isSafeInteger(value) ||

      value < minimum ||

      value > maximum

    ) {

      return fallback;

    }

    return value;

  }


  private readEmail(

    value: unknown,

    fallback: string

  ): string {

    if (typeof value !== 'string') {

      return fallback;

    }

    const email = value.trim();

    if (

      email.length > 254 ||

      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

    ) {

      return fallback;

    }

    return email;

  }

}
