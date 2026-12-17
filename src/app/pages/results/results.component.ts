import {
  Component,
  inject,
  signal,
  computed,
  OnInit,
  OnDestroy
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  LucideAngularModule,
  History,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock,
  Layers,
  TrendingUp,
  AlertCircle,
  RefreshCw,
  LoaderCircle,
  ShieldCheck,
  ArrowDown
} from 'lucide-angular';


// =============================================
// SHARED COMPONENTS
// =============================================

import { PredictionCard } from
  '../../shared/components/prediction-card/prediction-card.component';

import { AdvertisementService } from
  '../../core/services/advertisement.service';

import { BannerAd } from
  '../../shared/components/banner-ad/banner-ad.component';

import { InFeedAd } from
  '../../shared/components/in-feed-ad/in-feed-ad.component';

import { SidebarAd } from
  '../../shared/components/sidebar-ad/sidebar-ad.component';

import { VipCard } from
  '../../shared/components/vip-card/vip-card/vip-card.component';


// =============================================
// SERVICES
// =============================================

import {
  ResultsService,
  ResultsCategory
} from '../../core/services/results.service';

import { GamesCategory } from
  '../../core/services/constants/games-category';


// =============================================
// DATE UTILITIES
// =============================================

import {
  getTodayDate,
  toIsoDate,
  fromIsoDate,
  shiftPredictionDate,
  formatPredictionDate,
  getDateNavigationItems,
  parsePredictionDate
} from '../../core/services/utils/date-utils';


type OutcomeFilter =
  'all' |
  'won' |
  'lost' |
  'pending';


@Component({

  selector: 'app-results',

  standalone: true,

  imports: [
    RouterLink,
    LucideAngularModule,
    PredictionCard,
    BannerAd,
    InFeedAd,
    SidebarAd,
    VipCard
  ],

  templateUrl: './results.component.html',

  styleUrl: './results.component.scss'

})
export class Results implements OnInit, OnDestroy {

  // =============================================
  // SERVICE
  // =============================================

  private readonly resultsService =
    inject(ResultsService);

  private readonly advertisementService =
    inject(AdvertisementService);

  readonly showBannerAd = computed(() =>
    this.advertisementService.canRender('banner')
  );

  readonly showSidebarAd = computed(() =>
    this.advertisementService.canRender('sidebar')
  );


  // =============================================
  // ICONS
  // =============================================

  readonly History = History;
  readonly CalendarDays = CalendarDays;
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;
  readonly CheckCircle = CheckCircle;
  readonly XCircle = XCircle;
  readonly Clock = Clock;
  readonly Layers = Layers;
  readonly TrendingUp = TrendingUp;
  readonly AlertCircle = AlertCircle;
  readonly RefreshCw = RefreshCw;
  readonly LoaderCircle = LoaderCircle;
  readonly ShieldCheck = ShieldCheck;
  readonly ArrowDown = ArrowDown;


  // =============================================
  // CONFIGURATION
  // =============================================

  readonly pageSize = 10;


  // =============================================
  // DATE STATE
  // =============================================

  readonly today = signal(getTodayDate());

  readonly selectedDate = signal(
    getTodayDate()
  );

  readonly maxDate = computed(() =>
    toIsoDate(this.today())
  );

  readonly selectedIsoDate = computed(() =>
    toIsoDate(this.selectedDate())
  );

  readonly formattedDate = computed(() =>
    formatPredictionDate(this.selectedDate())
  );

  readonly dateNavigation = computed(() => {

    const proposedEnd = shiftPredictionDate(
      this.selectedDate(),
      3
    );

    const endDate =
      parsePredictionDate(proposedEnd) >
      parsePredictionDate(this.today())

        ? this.today()

        : proposedEnd;

    return getDateNavigationItems(endDate, 7);

  });

  readonly canGoNext = computed(() =>

    parsePredictionDate(this.selectedDate()) <
    parsePredictionDate(this.today())

  );

  // =============================================
// IN-FEED ADVERTISEMENT PLACEMENT
// =============================================

shouldDisplayInFeedAd(
  index: number,
  totalItems: number
): boolean {

  return this.advertisementService
    .shouldDisplayInFeedAd(index, totalItems);

}


  // =============================================
  // CATEGORY FILTER
  // =============================================

  readonly selectedCategory =
    signal<ResultsCategory>('all');

  readonly categories: {
    value: ResultsCategory;
    label: string;
  }[] = [

    {
      value: 'all',
      label: 'All Categories'
    },

    {
      value: GamesCategory.FREE,
      label: 'Free Tips'
    },

    {
      value: GamesCategory.BASKETBALL,
      label: 'Basketball'
    }

  ];


  // =============================================
  // OUTCOME FILTER
  // =============================================

  readonly selectedOutcome =
    signal<OutcomeFilter>('all');

  readonly outcomeFilters: {
    value: OutcomeFilter;
    label: string;
  }[] = [

    { value: 'all', label: 'All' },

    { value: 'won', label: 'Won' },

    { value: 'lost', label: 'Lost' },

    { value: 'pending', label: 'Pending' }

  ];


  // =============================================
  // FIRESTORE STATE
  // =============================================

  readonly results = this.resultsService.results;

  readonly loading = this.resultsService.loading;

  readonly error = this.resultsService.error;


  // =============================================
  // STATISTICS
  // =============================================

  readonly statistics = computed(() => {

    const results = this.results();

    const total = results.length;

    const won = results.filter(
      item => item.outCome === 'true'
    ).length;

    const lost = results.filter(
      item => item.outCome === 'false'
    ).length;

    const pending = total - won - lost;

    const completed = won + lost;

    const winRate = completed > 0

      ? (won / completed) * 100

      : null;

    return {

      total,

      won,

      lost,

      pending,

      completed,

      winRate

    };

  });


  // =============================================
  // FILTERED RESULTS
  // =============================================

  readonly filteredResults = computed(() => {

    const outcome = this.selectedOutcome();

    return this.results().filter(item => {

      switch (outcome) {

        case 'won':
          return item.outCome === 'true';

        case 'lost':
          return item.outCome === 'false';

        case 'pending':
          return (
            item.outCome !== 'true' &&
            item.outCome !== 'false'
          );

        default:
          return true;

      }

    });

  });


  // =============================================
  // DISPLAY PAGINATION
  // =============================================

  readonly visibleCount =
    signal(this.pageSize);

  readonly visibleResults = computed(() =>

    this.filteredResults().slice(
      0,
      this.visibleCount()
    )

  );

  readonly hasMore = computed(() =>

    this.visibleCount() <
    this.filteredResults().length

  );


  // =============================================
  // INITIALIZATION
  // =============================================

  ngOnInit(): void {

    this.loadResults();

  }


  // =============================================
  // DATE SELECTION
  // =============================================

  selectDate(date: string): void {

    this.today.set(getTodayDate());

    const timestamp = parsePredictionDate(date);

    if (
      !Number.isFinite(timestamp) ||
      timestamp > parsePredictionDate(this.today())
    ) {
      return;
    }

    if (date === this.selectedDate()) {
      return;
    }

    this.selectedDate.set(date);

    this.loadResults();

  }


  previousDate(): void {

    this.selectDate(
      shiftPredictionDate(
        this.selectedDate(),
        -1
      )
    );

  }


  nextDate(): void {

    this.selectDate(
      shiftPredictionDate(
        this.selectedDate(),
        1
      )
    );

  }


  selectToday(): void {

    this.selectDate(getTodayDate());

  }


  onCalendarChange(event: Event): void {

    const input =
      event.target as HTMLInputElement;

    const date = fromIsoDate(input.value);

    if (date) {

      this.selectDate(date);

    }

  }


  // =============================================
  // CATEGORY SELECTION
  // =============================================

  onCategoryChange(event: Event): void {

    const select =
      event.target as HTMLSelectElement;

    const category = this.categories.find(
      item => item.value === select.value
    );

    if (!category) {
      return;
    }

    this.selectedCategory.set(category.value);

    this.loadResults();

  }


  // =============================================
  // OUTCOME SELECTION
  // =============================================

  selectOutcome(outcome: OutcomeFilter): void {

    this.selectedOutcome.set(outcome);

    this.visibleCount.set(this.pageSize);

  }


  // =============================================
  // LOAD RESULTS
  // =============================================

  private loadResults(): void {

    this.visibleCount.set(this.pageSize);

    this.resultsService.loadResults(

      this.selectedDate(),

      this.selectedCategory()

    );

  }


  // =============================================
  // LOAD MORE
  // =============================================

  loadMore(): void {

    this.visibleCount.update(
      count => count + this.pageSize
    );

  }


  // =============================================
  // RETRY
  // =============================================

  retryResults(): void {

    this.resultsService.retry();

  }


  // =============================================
  // CLEANUP
  // =============================================

  ngOnDestroy(): void {

    this.resultsService.stopListening();

  }

}