import {
    Injectable,
    inject,
    signal,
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
    GamesCategory
  } from './constants/games-category';
  
  import {
    getTodayDate,
    parsePredictionDate,
    parseMatchTime
  } from './utils/date-utils';
  
  
  export type ResultsCategory =
    'all' |
    typeof GamesCategory.FREE |
    typeof GamesCategory.BASKETBALL;
  
  
  @Injectable({
    providedIn: 'root'
  })
  export class ResultsService {
  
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
    // FIRESTORE LISTENER
    // =============================================
  
    private unsubscribe: Unsubscribe | null = null;
  
  
    // =============================================
    // INTERNAL STATE
    // =============================================
  
    private readonly resultsState =
      signal<FirestorePredictionDocument[]>([]);
  
    private readonly loadingState =
      signal(false);
  
    private readonly errorState =
      signal<string | null>(null);
  
    private readonly selectedDateState =
      signal(getTodayDate());
  
    private readonly selectedCategoryState =
      signal<ResultsCategory>('all');
  
  
    // =============================================
    // PUBLIC STATE
    // =============================================
  
    readonly results =
      this.resultsState.asReadonly();
  
    readonly loading =
      this.loadingState.asReadonly();
  
    readonly error =
      this.errorState.asReadonly();
  
    readonly selectedDate =
      this.selectedDateState.asReadonly();
  
    readonly selectedCategory =
      this.selectedCategoryState.asReadonly();
  
  
    constructor() {
  
      this.destroyRef.onDestroy(() => {
        this.stopListening();
      });
  
    }
  
  
    // =============================================
    // LOAD RESULTS
    // =============================================
  
    loadResults(
      date: string,
      category: ResultsCategory = 'all'
    ): void {
  
      this.stopListening();
  
      this.resultsState.set([]);
  
      this.errorState.set(null);
  
      if (
        !Number.isFinite(parsePredictionDate(date))
      ) {
  
        this.errorState.set('Invalid date selected.');
  
        return;
  
      }
  
      this.selectedDateState.set(date);
  
      this.selectedCategoryState.set(category);
  
      this.loadingState.set(true);
  
      try {
  
        const predictionsRef = collection(
          this.firebaseService.firestore,
          'dailySingles'
        );
  
        // Only retrieve publicly accessible
        // prediction categories.
  
        const categoryFilter =
          category === 'all'
  
            ? where(
                'category',
                'in',
                [
                  GamesCategory.FREE,
                  GamesCategory.BASKETBALL
                ]
              )
  
            : where(
                'category',
                '==',
                category
              );
  
  
        const resultsQuery = query(
  
          predictionsRef,
  
          where('Date', '==', date),
  
          categoryFilter
  
        );
  
  
        this.unsubscribe = onSnapshot(
  
          resultsQuery,
  
          snapshot => {
  
            this.ngZone.run(() => {
  
              const results = snapshot.docs
  
                .map(document =>
  
                  this.mapPrediction(
                    document.id,
                    document.data()
                  )
  
                )
  
                .sort((a, b) =>
  
                  parseMatchTime(a.Time) -
                  parseMatchTime(b.Time)
  
                );
  
              this.resultsState.set(results);
  
              this.loadingState.set(false);
  
              this.errorState.set(null);
  
            });
  
          },
  
          error => {
  
            this.ngZone.run(() => {
  
              this.unsubscribe = null;
  
              this.loadingState.set(false);
  
              this.errorState.set(
                'Unable to retrieve match results.'
              );
  
              console.error(
                '[ResultsService] Firestore error:',
                error
              );
  
            });
  
          }
  
        );
  
      } catch (error) {
  
        this.loadingState.set(false);
  
        this.errorState.set(
          'Unable to initialize results.'
        );
  
        console.error(
          '[ResultsService] Initialization error:',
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
  
        id,
  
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
    // NORMALIZE VALUES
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
    // RETRY
    // =============================================
  
    retry(): void {
  
      this.loadResults(
        this.selectedDateState(),
        this.selectedCategoryState()
      );
  
    }
  
  
    // =============================================
    // CLEANUP
    // =============================================
  
    stopListening(): void {
  
      if (this.unsubscribe) {
  
        this.unsubscribe();
  
        this.unsubscribe = null;
  
      }
  
      this.loadingState.set(false);
  
    }
  
  }  