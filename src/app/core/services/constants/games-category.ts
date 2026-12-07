export const GamesCategory = {

    FREE: '1',
  
    SINGLE: '2',
  
    BASKETBALL: '3',
  
    VIP: '4'
  
  } as const;
  
  export type GamesCategoryType =
    typeof GamesCategory[keyof typeof GamesCategory];
  