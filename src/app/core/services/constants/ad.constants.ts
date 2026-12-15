import type {
  AdvertisementConfiguration
} from '../models/advertisement.model';


// =============================================
// GLOBAL ADVERTISEMENT CONFIGURATION
// =============================================

export const AD_CONFIG = {

  enabled: true,

  mode: 'placeholder',

  
  // ===========================================
  // GOOGLE ADSENSE
  // ===========================================

  adsense: {

    publisherId: '',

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

    networkCode: '',

    rewardedAdUnit: ''

  },


  // ===========================================
  // ADVERTISEMENT PLACEMENTS
  // ===========================================

  placements: {

    bannerEnabled: true,

    inFeedEnabled: true,

    sidebarEnabled: true,

    rewardedEnabled: false,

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

    '/forgot-password'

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

  scriptTimeoutMs: 15000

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
// ADVERTISEMENT LABEL
// =============================================

export const AD_LABEL = 'Advertisement';
