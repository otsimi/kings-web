import {
    PredictionCategory
  } from '../models/category.model';
  
  import {
    GamesCategory
  } from './games-category';
  
  export const PREDICTION_CATEGORIES:
    PredictionCategory[] = [
  
    {
      id: GamesCategory.FREE,
      title: 'Free Tips',
      description: 'Daily free football predictions',
      route: '/predictions/free',
      icon: 'gift',
      premium: false
    },
  
    {
      id: GamesCategory.SINGLE,
      title: 'Single Tips',
      description: 'Selected individual match predictions',
      route: '/predictions/single',
      icon: 'target',
      premium: false
    },
  
    {
      id: GamesCategory.BASKETBALL,
      title: 'Basketball Tips',
      description: 'Daily basketball match predictions',
      route: '/predictions/basketball',
      icon: 'basketball',
      premium: false
    },
  
    {
      id: GamesCategory.VIP,
      title: 'VIP Tips',
      description: 'Premium football predictions',
      route: '/vip',
      icon: 'crown',
      premium: true
    }
  
  ];
  