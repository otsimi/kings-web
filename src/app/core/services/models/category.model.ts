import {
    GamesCategoryType
  } from '../constants/games-category';
  
  export interface PredictionCategory {
  
    id: GamesCategoryType;
  
    title: string;
  
    description: string;
  
    route: string;
  
    icon: string;
  
    premium: boolean;
  
  }
  