export interface Prediction {

    id?: string;
  
    league: string;
  
    Time: string;
  
    Games: string;
  
    Results: string;
  
    Prediction: string;
  
    Odds: string;
  
    Date: string;
  
    outCome: string;
  
    category: string;
  
  }
  export interface FirestorePrediction {

  league: string;

  Games: string;

  Time: string;

  Prediction: string;

  Odds: string;

  Results: string;

  Date: string;

  outCome: string;

  category: string;

}

export interface FirestorePredictionDocument
  extends FirestorePrediction {

  id: string;

}
  