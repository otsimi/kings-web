import {
    Prediction
  } from '../models/prediction.model';
  
  import {
    GamesCategory
  } from './games-category';
  
  import {
    formatPredictionDate,
    getPastDate
  } from '../utils/date-utils';
  
  export const MOCK_CURRENT_PREDICTIONS:
    Prediction[] = [
  
    {
      id: 'mock-1',
      league: 'England - Premier League',
      Time: '18:30',
      Games: 'Arsenal vs Chelsea',
      Results: '',
      Prediction: 'Over 1.5',
      Odds: '1.45',
      Date: formatPredictionDate(),
      outCome: '',
      category: GamesCategory.FREE
    },
  
    {
      id: 'mock-2',
      league: 'Spain - La Liga',
      Time: '20:00',
      Games: 'Barcelona vs Sevilla',
      Results: '',
      Prediction: 'Home Win',
      Odds: '1.60',
      Date: formatPredictionDate(),
      outCome: '',
      category: GamesCategory.FREE
    },
  
    {
      id: 'mock-3',
      league: 'Italy - Serie A',
      Time: '21:45',
      Games: 'Inter Milan vs Roma',
      Results: '',
      Prediction: 'Over 2.5',
      Odds: '1.85',
      Date: formatPredictionDate(),
      outCome: '',
      category: GamesCategory.FREE
    },
  
    {
      id: 'mock-4',
      league: 'Germany - Bundesliga',
      Time: '19:30',
      Games: 'Bayern Munich vs Dortmund',
      Results: '',
      Prediction: 'Both Teams To Score',
      Odds: '1.70',
      Date: formatPredictionDate(),
      outCome: '',
      category: GamesCategory.FREE
    }
  
  ];
  
  export const MOCK_PAST_PREDICTIONS:
    Prediction[] = [
  
    {
      id: 'mock-5',
      league: 'England - Premier League',
      Time: '18:30',
      Games: 'Liverpool vs Everton',
      Results: '2 - 1',
      Prediction: 'Over 1.5',
      Odds: '1.50',
      Date: getPastDate(1),
      outCome: 'true',
      category: GamesCategory.FREE
    },
  
    {
      id: 'mock-6',
      league: 'Spain - La Liga',
      Time: '20:00',
      Games: 'Real Madrid vs Valencia',
      Results: '3 - 0',
      Prediction: 'Home Win',
      Odds: '1.55',
      Date: getPastDate(1),
      outCome: 'true',
      category: GamesCategory.FREE
    },
  
    {
      id: 'mock-7',
      league: 'Italy - Serie A',
      Time: '21:45',
      Games: 'AC Milan vs Napoli',
      Results: '1 - 0',
      Prediction: 'Over 2.5',
      Odds: '1.80',
      Date: getPastDate(2),
      outCome: 'false',
      category: GamesCategory.FREE
    }
  
  ];
  