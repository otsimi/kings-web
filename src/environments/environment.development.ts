export const environment = {

  production: false,

  apiBaseUrl:
    'https://tips-solutions-api.brightonobadia058.workers.dev/api',

  firebase: {
    apiKey: 'AIzaSyCi4YPSbYwJIiFGlBpr89NfbKsXqkpTKok',
    authDomain: 'kings--predictions.firebaseapp.com',
    projectId: 'kings--predictions',
    storageBucket: 'kings--predictions.firebasestorage.app',
    messagingSenderId: '1000455574725',
    appId: '1:1000455574725:web:70f1a16f1ac2b4938f8cac'
  },

  app: {
    name: 'Kings Predictions',
    demoMode: false,
    vipPrice: 2,
    vipDurationHours: 24
  },

  payment: {
    sandboxEnabled: false,
    liveEnabled: false,
  
    apiBaseUrl:
      'https://tips-solutions-api.brightonobadia058.workers.dev',
  
    mode: 'test' as const,
    vipPrice: 250,
    vipAmountMinor: 25000,
    currency: 'KES',
    durationHours: 24
  }

};