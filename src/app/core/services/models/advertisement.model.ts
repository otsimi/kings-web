export type AdProvider =
  | 'adsense'
  | 'ad-manager';

export type AdMode =
  | 'disabled'
  | 'placeholder'
  | 'live';

export type AdPlacement =
  | 'banner'
  | 'in-feed'
  | 'sidebar'
  | 'rewarded'
  | 'anchor';

  export type AdStatus =

  | 'idle'

  | 'loading'

  | 'ready'

  | 'displayed'

  | 'no-fill'

  | 'timeout'

  | 'error'

  | 'disabled';


// =============================================
// ADSENSE CONFIGURATION
// =============================================

export interface AdSenseConfiguration {

  publisherId: string;

  clientId: String;

  slots: {

    banner: string;

    inFeed: string;

    sidebar: string;

  };

}


// =============================================
// GOOGLE AD MANAGER CONFIGURATION
// =============================================

export interface AdManagerConfiguration {

  networkCode: string;

  rewardedAdUnit: string;

}


// =============================================
// ADVERTISEMENT PLACEMENTS
// =============================================

export interface AdPlacementConfiguration {

  bannerEnabled: boolean;

  inFeedEnabled: boolean;

  sidebarEnabled: boolean;

  rewardedEnabled: boolean;

  anchorEnabled: boolean;

}


// =============================================
// GLOBAL ADVERTISEMENT CONFIGURATION
// =============================================

export interface AdvertisementConfiguration {

  enabled: boolean;

  mode: AdMode;

  adsense: AdSenseConfiguration;

  adManager: AdManagerConfiguration;

  placements: AdPlacementConfiguration;

  inFeedInterval: number;

  excludedRoutes: readonly string[];

}


// =============================================
// REWARDED ADVERTISEMENT
// =============================================

export type RewardedAdOutcome =
  | 'granted'
  | 'closed'
  | 'unavailable'
  | 'cancelled'
  | 'error';

export interface RewardedAdResult {

  outcome: RewardedAdOutcome;

  rewardGranted: boolean;

  message?: string;

}
