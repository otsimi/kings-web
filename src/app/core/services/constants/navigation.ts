export interface NavigationItem {
    label: string;
    route: string;
    icon: string;
    exact?: boolean;
  }
  
  export const MAIN_NAVIGATION: NavigationItem[] = [
    {
      label: 'Home',
      route: '/',
      icon: 'house',
      exact: true
    },
    {
      label: 'Predictions',
      route: '/predictions/free',
      icon: 'list'
    },
    {
      label: 'Results',
      route: '/results',
      icon: 'history'
    },
    {
      label: 'Support',
      route: '/contact',
      icon: 'mail'
    }
  ];
  
  export const PREDICTION_NAVIGATION: NavigationItem[] = [
    {
      label: 'Free Tips',
      route: '/predictions/free',
      icon: 'gift'
    },
    {
      label: 'Single Tips',
      route: '/predictions/single',
      icon: 'target'
    },
    {
      label: 'Basketball Tips',
      route: '/predictions/basketball',
      icon: 'circle-dot'
    },
    {
      label: 'VIP Tips',
      route: '/vip',
      icon: 'crown'
    }
  ];
  
  export const MOBILE_NAVIGATION: NavigationItem[] = [
    {
      label: 'Home',
      route: '/',
      icon: 'house',
      exact: true
    },
    {
      label: 'Predictions',
      route: '/predictions/free',
      icon: 'list'
    },
    {
      label: 'Results',
      route: '/results',
      icon: 'history'
    },
    {
      label: 'VIP',
      route: '/vip',
      icon: 'crown'
    },
    {
      label: 'Support',
      route: '/support',
      icon: 'mail'
    }
  ];
  
  export const INFORMATION_NAVIGATION: NavigationItem[] = [
    {
      label: 'Privacy Policy',
      route: '/privacy-policy',
      icon: 'shield'
    },
    {
      label: 'Terms & Conditions',
      route: '/terms',
      icon: 'file-text'
    },
    {
      label: 'Contact Support',
      route: '/contact',
      icon: 'mail'
    }
  ];