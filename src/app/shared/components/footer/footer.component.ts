
import { Component } from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  LucideAngularModule,
  Crown,
  Mail,
  ShieldCheck,
  ArrowUp
} from 'lucide-angular';

import {
  PREDICTION_NAVIGATION,
  INFORMATION_NAVIGATION
} from '../../../core/services/constants/navigation';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [
    RouterLink,
    LucideAngularModule
  ],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss'
})
export class Footer {

  readonly Crown = Crown;
  readonly Mail = Mail;
  readonly ShieldCheck = ShieldCheck;
  readonly ArrowUp = ArrowUp;

  readonly currentYear = new Date().getFullYear();

  readonly predictionNavigation =
    PREDICTION_NAVIGATION;

  readonly informationNavigation =
    INFORMATION_NAVIGATION;

  scrollToTop(): void {

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth'
    });
  }
}
