import {
    Gift,
    Target,
    Circle,
    Crown
  } from 'lucide-angular';
  
  import {
    GamesCategory,
    GamesCategoryType
  } from './games-category';
  
  export type PredictionCategorySlug =
    'free' |
    'single' |
    'basketball' |
    'vip';
  
  export const CATEGORY_PAGE_CONFIG = {
  
    free: {
  
      slug: 'free',
  
      category: GamesCategory.FREE,
  
      title: 'Free Tips',
  
      description:
        'Explore daily match predictions available to everyone.',
  
      icon: Gift,
  
      route: '/predictions/free',
  
      requiresVip: false,
  
      requiresReward: false
  
    },
  
    single: {
  
      slug: 'single',
  
      category: GamesCategory.SINGLE,
  
      title: 'Single Tips',
  
      description:
        'Explore selected individual match predictions.',
  
      icon: Target,
  
      route: '/predictions/single',
  
      requiresVip: false,
  
      requiresReward: true
  
    },
  
    basketball: {
  
      slug: 'basketball',
  
      category: GamesCategory.BASKETBALL,
  
      title: 'Basketball Tips',
  
      description:
        'Explore basketball predictions from different competitions.',
  
      icon: Circle,
  
      route: '/predictions/basketball',
  
      requiresVip: false,
  
      requiresReward: false
  
    },
  
    vip: {
  
      slug: 'vip',
  
      category: GamesCategory.VIP,
  
      title: 'VIP Tips',
  
      description:
        'Discover our premium match predictions.',
  
      icon: Crown,
  
      route: '/predictions/vip',
  
      requiresVip: true,
  
      requiresReward: false
  
    }
  
  } as const;
  
  export type CategoryPageConfig =
    typeof CATEGORY_PAGE_CONFIG[
      PredictionCategorySlug
    ];
  
  export function isPredictionCategory(
    value: string | null
  ): value is PredictionCategorySlug {
  
    return value !== null &&
      Object.prototype.hasOwnProperty.call(
        CATEGORY_PAGE_CONFIG,
        value
      );
  
  }  