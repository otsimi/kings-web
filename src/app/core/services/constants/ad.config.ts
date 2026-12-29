import type {
  AdvertisementConfiguration
} from '../models/advertisement.model';

import {
  environment
} from '../../../../environments/environment';


// =============================================
// PRODUCTION ADVERTISEMENT APPROVAL
// =============================================

export const LIVE_ADS_APPROVED = false;

export const LIVE_REWARDED_ADS_APPROVED = false;


// =============================================
// ADVERTISEMENT CONFIGURATION
// =============================================

export const AD_CONFIG = {

  enabled:
    !environment.production || LIVE_ADS_APPROVED,

  mode: environment.production
    ? LIVE_ADS_APPROVED
      ? 'live'
      : 'disabled'
    : 'placeholder',


  // ===========================================
  // GOOGLE ADSENSE
  // ===========================================

  adsense: {

    publisherId: 'pub-9983905242052880',

    clientId: 'ca-pub-9983905242052880',

    slots: {

      banner: '',

      inFeed: '',

      sidebar: ''

    }

  },


  // ===========================================
  // GOOGLE AD MANAGER
  // ===========================================

  adManager: {

    networkCode: '23419572139',
  
    rewardedAdUnit:
      '/23419572139/kings_single_tips_rewarded'
  
  },


  // ===========================================
  // ADVERTISEMENT PLACEMENTS
  // ===========================================

  placements: {

    bannerEnabled: true,

    inFeedEnabled: true,

    sidebarEnabled: true,

    rewardedEnabled: true,

    anchorEnabled: false

  },


  // ===========================================
  // IN-FEED CONFIGURATION
  // ===========================================

  inFeedInterval: 2,


  // ===========================================
  // AD-FREE ROUTES
  // ===========================================

  excludedRoutes: [

    '/vip',

    '/predictions/vip',

    '/predictions/4',

    '/checkout',

    '/payment-sandbox',

    '/payment/callback',

    '/account',

    '/login',

    '/register',

    '/forgot-password',

    '/support'

  ]

} as const satisfies AdvertisementConfiguration;


// =============================================
// ADVERTISEMENT SDK CONFIGURATION
// =============================================

export const AD_SDK = {

  adsenseUrl:
    'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js',

  adManagerUrl:
    'https://securepubads.g.doubleclick.net/tag/js/gpt.js',

  scriptTimeoutMs: 15_000

} as const;


// =============================================
// ADVERTISEMENT LIFECYCLE CONFIGURATION
// =============================================

export const AD_LIFECYCLE = {

  availableWidthTimeoutMs: 10_000,

  fillTimeoutMs: 20_000

} as const;

export const SINGLE_TIPS_ACCESS_CONFIG = {

  temporaryFreeProductionAccess: true

} as const;


// =============================================
// ADVERTISEMENT DIMENSIONS
// =============================================

export const AD_DIMENSIONS = {

  banner: {

    minHeight: 90,

    mobileMinHeight: 50

  },

  inFeed: {

    minHeight: 120

  },

  sidebar: {

    minHeight: 250,

    maxWidth: 300

  }

} as const;


// =============================================
// REWARDED ADVERTISEMENT CONFIGURATION
// =============================================

export const REWARDED_AD_CONFIG = {

  storageKey: 'kings_single_tips_access_v1',

  timeZone: 'Africa/Nairobi',

  requestTimeoutMs: 20_000,

  sessionTimeoutMs: 180_000,

  developmentSimulationEnabled: true,

  developmentSimulationDurationMs: 3_000

} as const;


// =============================================
// ADVERTISEMENT LABEL
// =============================================

export const AD_LABEL = 'Advertisements';
