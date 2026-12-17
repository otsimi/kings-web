import {
  Component,
  inject,
  signal,
  computed,
  effect,
  untracked,
  OnInit,
  OnDestroy,
  DestroyRef
} from '@angular/core';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import { Title } from '@angular/platform-browser';

import {
  LucideAngularModule,
  ArrowRight,
  CalendarDays,
  History,
  Crown,
  LockKeyhole,
  AlertCircle,
  RefreshCw,
  LoaderCircle,
  ChevronRight,
  ShieldCheck
} from 'lucide-angular';

import { AdvertisementService } from
  '../../core/services/advertisement.service';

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



// =============================================
// SERVICES
// =============================================

import { PredictionService } from
  '../../core/services/prediction.service';


// =============================================
// CONFIGURATION
// =============================================

import {
  CATEGORY_PAGE_CONFIG,
  PredictionCategorySlug,
  isPredictionCategory
} from '../../core/services/constants/category-page-config';

import { getFormattedToday } from
  '../../core/services/utils/date-utils';


import { RewardedAdService } from '../../core/services/rewarded-ad.service';
import { SingleTipsAccessService } from '../../core/services/single-tips-access.service';

type PredictionTab = 'current' | 'past';


@Component({

  selector: 'app-predictions',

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

  templateUrl: './predictions.component.html',

  styleUrl: './predictions.component.scss'

})
export class Predictions
  implements OnInit, OnDestroy {

  // =============================================
  // DEPENDENCIES
  // =============================================

  private readonly route =
    inject(ActivatedRoute);

  private readonly router =
    inject(Router);

  private readonly titleService =
    inject(Title);

  private readonly destroyRef =
    inject(DestroyRef);

  private readonly predictionService =
    inject(PredictionService);

  private readonly advertisementService =
    inject(AdvertisementService);

  private readonly rewardedAdService = inject(RewardedAdService);
  private readonly singleTipsAccess = inject(SingleTipsAccessService);
  private readonly categoryReady = signal(false);
  private destroyed = false;
  private requestVersion = 0;

  readonly rewardBusy = this.rewardedAdService.busy;
  readonly rewardAvailable = this.rewardedAdService.isAvailable;
  readonly rewardSimulation = this.rewardedAdService.isSimulation;
  readonly rewardMessage = signal('');

  readonly showBannerAd = computed(() =>
    this.advertisementService.canRender('banner')
  );

  readonly showSidebarAd = computed(() =>
    this.advertisementService.canRender('sidebar')
  );


  // =============================================
  // ICONS
  // =============================================

  readonly ArrowRight = ArrowRight;
  readonly CalendarDays = CalendarDays;
  readonly History = History;
  readonly Crown = Crown;
  readonly LockKeyhole = LockKeyhole;
  readonly AlertCircle = AlertCircle;
  readonly RefreshCw = RefreshCw;
  readonly LoaderCircle = LoaderCircle;
  readonly ChevronRight = ChevronRight;
  readonly ShieldCheck = ShieldCheck;


  // =============================================
  // CATEGORY STATE
  // =============================================

  readonly categorySlug =
    signal<PredictionCategorySlug>('free');

  readonly categoryConfig = computed(() =>

    CATEGORY_PAGE_CONFIG[
      this.categorySlug()
    ]

  );

  readonly categories =
    Object.values(CATEGORY_PAGE_CONFIG);


  // =============================================
  // TAB STATE
  // =============================================

  readonly activeTab =
    signal<PredictionTab>('current');


  // =============================================
  // ADVERTISEMENT CONFIGURATION
  // =============================================

  


  // =============================================
  // ACCESS CONTROL
  // =============================================

  // Temporary UI restrictions until the
  // permanent access systems are implemented.

  // =============================================
// ACCESS CONTROL
// =============================================

readonly isLocked = computed(() => {

  const config = this.categoryConfig();

  return (
    config.requiresVip ||
    (config.requiresReward && !this.singleTipsAccess.hasAccess()) ||
    !this.isPublicCategory(config.category)
  );

});


  // =============================================
  // FIRESTORE STATE
  // =============================================

  readonly loading =
    this.predictionService.loading;

  readonly error =
    this.predictionService.error;


  // =============================================
  // CURRENT PREDICTIONS
  // =============================================

  
// =============================================
// CURRENT PREDICTIONS
// =============================================

readonly currentPredictions = computed(() => {

  if (this.isLocked()) {
    return [];
  }

  const categoryId =
    this.categoryConfig().category;

  return this.predictionService
    .currentPredictions()
    .filter(prediction =>
      prediction.category === categoryId
    );

});


// =============================================
// PAST PREDICTIONS
// =============================================

readonly pastPredictions = computed(() => {

  if (this.isLocked()) {
    return [];
  }

  const categoryId =
    this.categoryConfig().category;

  return this.predictionService
    .pastPredictions()
    .filter(prediction =>
      prediction.category === categoryId
    );

});


  // =============================================
  // VISIBLE PREDICTIONS
  // =============================================

  readonly visiblePredictions = computed(() => {

    return this.activeTab() === 'current'

      ? this.currentPredictions()

      : this.pastPredictions();

  });


  // =============================================
  // CURRENT DATE
  // =============================================

  readonly today = computed(() => {

    this.predictionService.today();

    return getFormattedToday();

  });


 
// =============================================
// INITIALIZATION
// =============================================

constructor() {
  effect(onCleanup => {
    if (!this.categoryReady() || this.isLocked()) return;
    const category = this.categoryConfig().category;
    untracked(() => this.predictionService.startListening(category));
    onCleanup(() => untracked(() => this.predictionService.stopListening()));
  }, { allowSignalWrites: true });
}

async unlockSingleTips(): Promise<void> {
  if (!this.categoryReady() || !this.categoryConfig().requiresReward ||
      !this.isLocked() || this.rewardBusy() || !this.rewardAvailable()) return;
  const version = ++this.requestVersion;
  this.rewardMessage.set('');
  const result = await this.rewardedAdService.showRewardedAd();
  if (this.destroyed || version !== this.requestVersion) return;
  this.rewardMessage.set(result.rewardGranted ? '' :
    result.message ?? 'No reward was granted. Please try again.');
}

cancelReward(): void {
  this.rewardedAdService.cancel();
}

ngOnInit(): void {

  this.route.paramMap

    .pipe(
      takeUntilDestroyed(this.destroyRef)
    )

    .subscribe(params => {

      this.categoryReady.set(false);
      ++this.requestVersion;
      this.rewardedAdService.cancel();
      this.rewardMessage.set('');
      const category =
        params.get('category');

      // Redirect legacy VIP routes.

      if (
        category === 'vip' ||
        category === '4'
      ) {

        this.predictionService.stopListening();

        void this.router.navigate(
          ['/vip'],
          { replaceUrl: true }
        );

        return;

      }

      // Reject unsupported categories.

      if (!isPredictionCategory(category)) {

        this.predictionService.stopListening();

        void this.router.navigate(
          ['/predictions/free'],
          { replaceUrl: true }
        );

        return;

      }

      this.loadCategory(category);

    });

}



  
// =============================================
// LOAD CATEGORY
// =============================================

private loadCategory(
  category: PredictionCategorySlug
): void {


  this.categorySlug.set(category);

  this.activeTab.set('current');

  const config =
    this.categoryConfig();

  const categoryId =
    config.category;


  // ===========================================
  // VIP ROUTE ENFORCEMENT
  // ===========================================

  if (
    config.requiresVip ||
    categoryId === '4'
  ) {

    void this.router.navigate(
      ['/vip'],
      { replaceUrl: true }
    );

    return;

  }


  // ===========================================
  // CATEGORY VALIDATION
  // ===========================================

  if (!this.isPublicCategory(categoryId)) {

    void this.router.navigate(
      ['/predictions/free'],
      { replaceUrl: true }
    );

    return;

  }

  


  // ===========================================
  // PAGE TITLE
  // ===========================================

  this.titleService.setTitle(
    `${config.title} | Kings Predictions`
  );


  // ===========================================
  // ACCESS RESTRICTIONS
  // ===========================================

  this.categoryReady.set(true);

}



  // =============================================
  // SWITCH TAB
  // =============================================

  selectTab(tab: PredictionTab): void {

    this.activeTab.set(tab);

  }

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
  // RETRY
  // =============================================

  retryPredictions(): void {

    if (!this.isLocked()) {

      this.predictionService.retry();

    }

  }


  // =============================================
  // CLEANUP
  // =============================================

  ngOnDestroy(): void {

    this.destroyed = true;
    ++this.requestVersion;
    this.rewardedAdService.cancel();
    this.predictionService.stopListening();

  }

  // =============================================
// GENERIC CATEGORY VALIDATION
// =============================================

private isPublicCategory(
  category: string
): boolean {

  return ['1', '2', '3'].includes(category);

}

}