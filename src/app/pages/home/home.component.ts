import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  LucideAngularModule,
  Crown,
  ArrowRight,
  CalendarDays,
  History,
  ShieldCheck,
  TrendingUp,
  Globe
} from 'lucide-angular';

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

import { PREDICTION_CATEGORIES } from
  '../../core/services/constants/prediction-categories';

import {
  MOCK_CURRENT_PREDICTIONS,
  MOCK_PAST_PREDICTIONS
} from '../../core/services/constants/mock-predictions';

import { Prediction } from
  '../../core/services/models/prediction.model';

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
export class Home {

  // Icons

  readonly Crown = Crown;
  readonly ArrowRight = ArrowRight;
  readonly CalendarDays = CalendarDays;
  readonly History = History;
  readonly ShieldCheck = ShieldCheck;
  readonly TrendingUp = TrendingUp;
  readonly Globe = Globe;

  // Prediction categories

  readonly categories = PREDICTION_CATEGORIES;

  // Temporary development data

  readonly currentPredictions =
    signal<Prediction[]>(MOCK_CURRENT_PREDICTIONS);

  readonly pastPredictions =
    signal<Prediction[]>(MOCK_PAST_PREDICTIONS);

  // Advertisement configuration

  readonly showAdPlaceholders = true;

  readonly inFeedAdInterval = 2;

  readonly isDemoMode = true;

  // Current date

  readonly today = new Intl.DateTimeFormat(
    'en-GB',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }
  ).format(new Date());

  // Platform features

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

}
