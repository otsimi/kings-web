import type {
  AdvertisementConfiguration
} from '../models/advertisement.model';

import {
  environment
} from '../../../../environments/environment';


// =============================================
// ADVERTISEMENT ACTIVATION
// =============================================

const LIVE_ADS_APPROVED = false;


// =============================================
// GLOBAL ADVERTISEMENT CONFIGURATION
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

    publisherId: 'pub-1676660293658637',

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