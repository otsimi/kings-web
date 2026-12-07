import {
  Injectable,
  inject,
  signal,
  computed,
  NgZone,
  DestroyRef
} from '@angular/core';

import {
  collection,
  query,
  where,
  onSnapshot,
  Unsubscribe,
  DocumentData
} from 'firebase/firestore';

import { FirebaseService } from './firebase.service';

import {
  FirestorePredictionDocument
} from './models/prediction.model';

import {
  GamesCategory,
  GamesCategoryType
} from './constants/games-category';

import {
  getTodayDate,
  parsePredictionDate,
  parseMatchTime
} from './utils/date-utils';


@Injectable({
  providedIn: 'root'
})
export class PredictionService {

  // =============================================
  // DEPENDENCIES
  // =============================================

  private readonly firebaseService =
    inject(FirebaseService);

  private readonly ngZone =
    inject(NgZone);

  private readonly destroyRef =
    inject(DestroyRef);


  // =============================================
  // FIRESTORE CONFIGURATION
  // =============================================

  private readonly collectionName = 'dailySingles';

  private unsubscribe: Unsubscribe | null = null;

  private dateTimer:
    ReturnType<typeof setInterval> | null = null;


  // =============================================
  // INTERNAL STATE
  // =============================================

  private readonly predictionsState =
    signal<FirestorePredictionDocument[]>([]);

  private readonly loadingState =
    signal<boolean>(false);

  private readonly errorState =
    signal<string | null>(null);

  private readonly selectedCategoryState =
    signal<GamesCategoryType>(GamesCategory.FREE);

  private readonly todayState =
    signal<string>(getTodayDate());


  // =============================================
  // PUBLIC READ-ONLY STATE
  // =============================================

  readonly predictions =
    this.predictionsState.asReadonly();

  readonly loading =
    this.loadingState.asReadonly();

  readonly error =
    this.errorState.asReadonly();

  readonly selectedCategory =
    this.selectedCategoryState.asReadonly();

  readonly today =
    this.todayState.asReadonly();


  // =============================================
  // CURRENT PREDICTIONS
  // =============================================

  readonly currentPredictions = computed(() => {

    const today = this.todayState();

    return this.predictionsState()

      .filter(prediction =>
        prediction.Date === today
      )

      .sort((a, b) =>
        parseMatchTime(a.Time) -
        parseMatchTime(b.Time)
      );

  });


  // =============================================
  // HISTORICAL PREDICTIONS
  // =============================================

  readonly pastPredictions = computed(() => {

    const todayTimestamp =
      parsePredictionDate(this.todayState());

    return this.predictionsState()

      .filter(prediction => {

        const predictionTimestamp =
          parsePredictionDate(prediction.Date);

        return (
          Number.isFinite(predictionTimestamp) &&
          predictionTimestamp < todayTimestamp
        );

      })

      .sort((a, b) => {

        const dateDifference =
          parsePredictionDate(b.Date) -
          parsePredictionDate(a.Date);

        if (dateDifference !== 0) {
          return dateDifference;
        }

        return (
          parseMatchTime(a.Time) -
          parseMatchTime(b.Time)
        );

      });

  });


  // =============================================
  // CONSTRUCTOR
  // =============================================

  constructor() {

    this.destroyRef.onDestroy(() => {
      this.stopListening();
    });

  }


  // =============================================
  // START REAL-TIME LISTENER
  // =============================================

  startListening(
    category: GamesCategoryType = GamesCategory.FREE
  ): void {

    // Prevent duplicate listeners

    if (
      this.unsubscribe &&
      this.selectedCategoryState() === category
    ) {
      return;
    }

    this.stopListening();

    this.selectedCategoryState.set(category);

    this.predictionsState.set([]);

    this.loadingState.set(true);

    this.errorState.set(null);

    this.todayState.set(getTodayDate());

    this.startDateTimer();

    try {

      const predictionsRef = collection(
        this.firebaseService.firestore,
        this.collectionName
      );

      const predictionsQuery = query(
        predictionsRef,
        where('category', '==', category)
      );

      this.unsubscribe = onSnapshot(

        predictionsQuery,

        snapshot => {

          this.ngZone.run(() => {

            const predictions = snapshot.docs

              .map(document =>
                this.mapPrediction(
                  document.id,
                  document.data()
                )
              )

              .filter(prediction =>
                Number.isFinite(
                  parsePredictionDate(prediction.Date)
                )
              );

            this.predictionsState.set(predictions);

            this.loadingState.set(false);

            this.errorState.set(null);

          });

        },

        error => {

          this.ngZone.run(() => {

            this.unsubscribe = null;

            this.loadingState.set(false);

            this.errorState.set(
              'Unable to load predictions. ' +
              'Please try again.'
            );

            console.error(
              '[PredictionService] Firestore error:',
              error
            );

          });

        }

      );

    } catch (error) {

      this.loadingState.set(false);

      this.errorState.set(
        'Unable to initialize predictions.'
      );

      console.error(
        '[PredictionService] Initialization error:',
        error
      );

    }

  }


  // =============================================
  // MAP FIRESTORE DOCUMENT
  // =============================================

  private mapPrediction(
    id: string,
    data: DocumentData
  ): FirestorePredictionDocument {

    return {

      id: id,

      league: this.toText(data['league']),

      Time: this.toText(data['Time']),

      Games: this.toText(data['Games']),

      Results: this.toText(data['Results']),

      Prediction: this.toText(data['Prediction']),

      Odds: this.toText(data['Odds']),

      Date: this.toText(data['Date']),

      outCome: this.toText(data['outCome']),

      category: this.toText(data['category'])

    };

  }


  // =============================================
  // NORMALIZE FIRESTORE VALUES
  // =============================================

  private toText(value: unknown): string {

    if (typeof value === 'string') {
      return value.trim();
    }

    if (
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      return String(value);
    }

    return '';

  }


  // =============================================
  // AUTOMATIC DATE REFRESH
  // =============================================

  private startDateTimer(): void {

    this.dateTimer = setInterval(() => {

      const today = getTodayDate();

      if (today !== this.todayState()) {

        this.ngZone.run(() => {
          this.todayState.set(today);
        });

      }

    }, 60_000);

  }


  // =============================================
  // RETRY
  // =============================================

  retry(): void {

    const category =
      this.selectedCategoryState();

    this.stopListening();

    this.startListening(category);

  }


  // =============================================
  // STOP REAL-TIME LISTENER
  // =============================================

  stopListening(): void {

    if (this.unsubscribe) {

      this.unsubscribe();

      this.unsubscribe = null;

    }

    if (this.dateTimer !== null) {

      clearInterval(this.dateTimer);

      this.dateTimer = null;

    }

    this.loadingState.set(false);

  }

}
