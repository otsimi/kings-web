import {
  Component,
  inject,
  computed,
  OnInit,
  OnDestroy
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  LucideAngularModule,
  Crown,
  ArrowRight,
  CalendarDays,
  History,
  ShieldCheck,
  TrendingUp,
  Globe,
  AlertCircle,
  RefreshCw,
  LoaderCircle
} from 'lucide-angular';


// =============================================
// SHARED COMPONENTS
// =============================================

import { CategoryCard } from
  '../../shared/components/category-card/category-card.component';

import { PredictionCard } from
  '../../shared/components/prediction-card/prediction-card.component';

import { BannerAd } from
  '../../shared/components/banner-ad/banner-ad.component';

import { InFeedAd } from
  '../../shared/components/in-feed-ad/in-feed-ad.component';

import { SidebarAd } from
  '../../shared/components/sidebar-ad/sidebar-ad.component';

import { VipCard } from
  '../../shared/components/vip-card/vip-card/vip-card.component';

  import { AdvertisementService } from
  '../../core/services/advertisement.service';


// =============================================
// SERVICES
// =============================================

import { PredictionService } from
  '../../core/services/prediction.service';


// =============================================
// CONSTANTS AND UTILITIES
// =============================================

import { PREDICTION_CATEGORIES } from
  '../../core/services/constants/prediction-categories';

import { GamesCategory } from
  '../../core/services/constants/games-category';

import { getFormattedToday } from
  '../../core/services/utils/date-utils';
import { BackendAuthService } from '../../core/services/backend-auth.service';


// =============================================
// COMPONENT CONFIGURATION
// =============================================

@Component({

  selector: 'app-home',

  standalone: true,

  imports: [
    RouterLink,
    LucideAngularModule,
    CategoryCard,
    PredictionCard,
    BannerAd,
    InFeedAd,
    SidebarAd,
    VipCard
  ],

  templateUrl: './home.component.html',

  styleUrl: './home.component.scss'

})
export class Home implements OnInit, OnDestroy {

  // =============================================
  // SERVICES
  // =============================================

  private readonly predictionService =
    inject(PredictionService);

    private readonly backendAuthService =
  inject(BackendAuthService);

  private readonly advertisementService =
  inject(AdvertisementService);


  // =============================================
  // ICONS
  // =============================================

  readonly Crown = Crown;
  readonly ArrowRight = ArrowRight;
  readonly CalendarDays = CalendarDays;
  readonly History = History;
  readonly ShieldCheck = ShieldCheck;
  readonly TrendingUp = TrendingUp;
  readonly Globe = Globe;
  readonly AlertCircle = AlertCircle;
  readonly RefreshCw = RefreshCw;
  readonly LoaderCircle = LoaderCircle;


  // =============================================
  // PREDICTION CATEGORIES
  // =============================================

  readonly categories =
    PREDICTION_CATEGORIES;


  // =============================================
// DASHBOARD CONFIGURATION
// =============================================

readonly currentPredictionLimit = 6;

readonly pastPredictionLimit = 4;


// =============================================
// ADVERTISEMENT CONFIGURATION
// =============================================

readonly showBannerAd = computed(() =>
  this.advertisementService.canRender('banner')
);

readonly showSidebarAd = computed(() =>
  this.advertisementService.canRender('sidebar')
);

  readonly loading =this.predictionService.loading;

  readonly error =
    this.predictionService.error;


  // =============================================
  // CURRENT PREDICTIONS
  // =============================================

  readonly currentPredictions = computed(() => {

    return this.predictionService

      .currentPredictions()

      .slice(0, this.currentPredictionLimit);

  });


  // =============================================
  // RECENT RESULTS
  // =============================================

  readonly pastPredictions = computed(() => {

    return this.predictionService

      .pastPredictions()

      .filter(prediction =>
        prediction.outCome === 'true' ||
        prediction.outCome === 'false'
      )

      .slice(0, this.pastPredictionLimit);

  });


  // =============================================
  // CURRENT DATE
  // =============================================

  readonly today = computed(() => {

    // Recalculate when the service date changes.

    this.predictionService.today();

    return getFormattedToday();

  });


  // =============================================
  // PLATFORM FEATURES
  // =============================================

  readonly features = [

    {
      icon: CalendarDays,
      title: 'Daily Predictions',
      description:
        'Explore regularly updated match predictions.'
    },

    {
      icon: Globe,
      title: 'Multiple Leagues',
      description:
        'Football and basketball from different competitions.'
    },

    {
      icon: History,
      title: 'Transparent Results',
      description:
        'Review previous predictions and match outcomes.'
    }

  ];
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
  // INITIALIZATION
  // =============================================
  
  ngOnInit(): void {

    this.predictionService.startListening(
      GamesCategory.FREE
    );

  }


  // =============================================
  // RETRY LOADING
  // =============================================

  retryPredictions(): void {

    this.predictionService.retry();

  }


  // =============================================
  // CLEANUP
  // =============================================

  ngOnDestroy(): void {

    this.predictionService.stopListening();

  }

}