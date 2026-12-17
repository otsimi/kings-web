export interface AppSettings {
  
    readonly maintenanceMode: boolean;
  
    readonly maintenanceMessage: string;
  
    readonly vipEnabled: boolean;
  
    readonly rewardedAdsEnabled: boolean;
  
    readonly bannerAdsEnabled: boolean;
  
    readonly interstitialAdsEnabled: boolean;
  
    readonly forceUpdate: boolean;
  
    readonly minimumVersionCode: number;
  
    readonly supportEmail: string;
  
  
    // WEB SETTINGS
  
    readonly webMaintenanceMode: boolean;
  
    readonly webAdsEnabled: boolean;
  
    readonly webBannerAdsEnabled: boolean;
  
    readonly webInFeedAdsEnabled: boolean;
  
    readonly webSidebarAdsEnabled: boolean;
  
    readonly webRewardedAdsEnabled: boolean;
  
    readonly webSingleTipsFreeAccess: boolean;
  
  }
  
  
  // =============================================
  // SETTINGS SYNCHRONIZATION STATUS
  // =============================================
  
  export type AppSettingsStatus =
  
    | 'idle'
  
    | 'loading'
  
    | 'ready'
  
    | 'missing'
  
    | 'error';
  
  
  // =============================================
  // SETTINGS SNAPSHOT
  // =============================================
  
  export interface AppSettingsSnapshot {
  
    readonly settings: AppSettings;
  
    readonly status: AppSettingsStatus;
  
    readonly error: string | null;
  
  }
  