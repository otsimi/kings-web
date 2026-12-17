import type {
    AppSettings
  } from '../models/app-settings.model';
  
  
  // =============================================
  // FIRESTORE DOCUMENT PATH
  // =============================================
  
  export const APP_SETTINGS_PATH = {
  
    collection: 'appConfig',
  
    document: 'settings'
  
  } as const;
  
  
  // =============================================
  // DEFAULT APPLICATION SETTINGS
  // =============================================
  
  export const DEFAULT_APP_SETTINGS: AppSettings = {
  
    maintenanceMode: false,
  
    maintenanceMessage:
      'Kings Predictions is currently undergoing maintenance. Please check back shortly.',
  
    vipEnabled: true,
  
    rewardedAdsEnabled: true,
  
    bannerAdsEnabled: true,
  
    interstitialAdsEnabled: true,
  
    forceUpdate: false,
  
    minimumVersionCode: 1,
  
    supportEmail: '',
  
  
    // WEB SETTINGS
  
    webMaintenanceMode: false,
  
    webAdsEnabled: true,
  
    webBannerAdsEnabled: true,
  
    webInFeedAdsEnabled: true,
  
    webSidebarAdsEnabled: true,
  
    webRewardedAdsEnabled: true,
  
    webSingleTipsFreeAccess: true
  
  };
  