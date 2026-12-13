export const AD_CONFIG = {

    enabled: false,
  
    testMode: true,
  
    adsense: {
  
      publisherId: '',
  
      slots: {
  
        banner: '',
  
        inFeed: '',
  
        sidebar: ''
  
      }
  
    },
  
    adManager: {
  
      networkCode: '',
  
      rewardedAdUnit: ''
  
    },
  
    placements: {
  
      bannerEnabled: true,
  
      inFeedEnabled: true,
  
      sidebarEnabled: true,
  
      rewardedEnabled: true,
  
      anchorEnabled: false
  
    },
  
    inFeedInterval: 2,
  
    excludedRoutes: [
  
      '/vip',
  
      '/checkout',
  
      '/payment-sandbox',
  
      '/payment/callback',
  
      '/account',
  
      '/login',
  
      '/register',
  
      '/forgot-password'
  
    ]
  
  } as const;
  