import type {
    SeoMetadata,
    SeoSiteConfig
  } from '../models/seo.model';
  
  export const SEO_CONFIG: SeoSiteConfig = {
  
    siteName: 'Kings Predictions',
  
    // Set the official HTTPS domain before deployment.
    siteUrl: 'https://example.com',
  
    locale: 'en_KE',
  
    defaultDescription:
      'Explore daily football and basketball predictions, free match tips, historical results and premium VIP predictions on Kings Predictions.',
  
    // Configure after creating the social sharing image.
    socialImagePath: '/images/og-image.png',
  
  };
  
  export const DEFAULT_SEO_METADATA: SeoMetadata = {
  
    title: 'Kings Predictions | Football & Basketball Predictions',
  
    description: SEO_CONFIG.defaultDescription,
  
    indexable: false
  
  };
  
  export const SEO_PAGE_METADATA:
    Readonly<Record<string, SeoMetadata>> = {
  
    // HOME
  
    '/': {
  
      title:
        'Kings Predictions | Daily Football & Basketball Predictions',
  
      description:
        'Explore daily football and basketball predictions, free match tips, match insights and historical results on Kings Predictions.',
  
      indexable: true,
  
      canonicalPath: '/'
  
    },
  
    // FREE PREDICTIONS
  
    '/predictions/free': {
  
      title:
        'Free Football Predictions Today | Kings Predictions',
  
      description:
        'Explore today’s free football predictions, match insights and selected football tips from Kings Predictions.',
  
      indexable: true,
  
      canonicalPath: '/predictions/free'
  
    },
  
    // SINGLE TIPS
  
    '/predictions/single': {
  
      title:
        'Today’s Single Football Tips | Kings Predictions',
  
      description:
        'Discover selected single football predictions, match insights and daily football tips on Kings Predictions.',
  
      indexable: true,
  
      canonicalPath: '/predictions/single'
  
    },
  
    // BASKETBALL
  
    '/predictions/basketball': {
  
      title:
        'Basketball Predictions Today | Kings Predictions',
  
      description:
        'Explore daily basketball predictions, selected match tips and basketball insights from Kings Predictions.',
  
      indexable: true,
  
      canonicalPath: '/predictions/basketball'
  
    },
  
    // HISTORICAL RESULTS
  
    '/results': {
  
      title:
        'Prediction Results & History | Kings Predictions',
  
      description:
        'Review historical football and basketball prediction results, previous match tips and prediction outcomes.',
  
      indexable: true,
  
      canonicalPath: '/results'
  
    },
  
    // VIP
  
    '/vip': {
  
      title:
        'VIP Football Predictions | Kings Predictions',
  
      description:
        'Discover Kings Premium VIP, offering 24-hour access to exclusive match predictions through a one-time payment.',
  
      indexable: true,
  
      canonicalPath: '/vip'
  
    },
  
    // SUPPORT
  
    '/support': {
  
      title:
        'Help & Support | Kings Predictions',
  
      description:
        'Find help with Kings Predictions accounts, VIP access, payments, predictions and frequently asked questions.',
  
      indexable: true,
  
      canonicalPath: '/support'
  
    },
  
    // AUTHENTICATION
  
    '/login': {
  
      title: 'Sign In | Kings Predictions',
  
      description:
        'Sign in to your Kings Predictions account.',
  
      indexable: false
  
    },
  
    '/register': {
  
      title: 'Create Account | Kings Predictions',
  
      description:
        'Create your Kings Predictions account.',
  
      indexable: false
  
    },
  
    '/forgot-password': {
  
      title: 'Reset Password | Kings Predictions',
  
      description:
        'Recover access to your Kings Predictions account.',
  
      indexable: false
  
    },
  
    // ACCOUNT
  
    '/account': {
  
      title: 'My Account | Kings Predictions',
  
      description:
        'Manage your Kings Predictions account and VIP access.',
  
      indexable: false
  
    },
  
    // CHECKOUT
  
    '/checkout': {
  
      title: 'Secure Checkout | Kings Predictions',
  
      description:
        'Complete your Kings VIP purchase securely.',
  
      indexable: false
  
    },
  
    // PAYMENT CALLBACK
  
    '/payment/callback': {
  
      title: 'Payment Confirmation | Kings Predictions',
  
      description:
        'Check your Kings Predictions payment confirmation.',
  
      indexable: false
  
    },
  
    // PAYMENT SANDBOX
  
    '/payment-sandbox': {
  
      title: 'Payment Sandbox | Kings Predictions',
  
      description:
        'Kings Predictions payment testing environment.',
  
      indexable: false
  
    }
  
  };