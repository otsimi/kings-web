import {
  Component,
  input,
  computed
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  LucideAngularModule,
  Gift,
  Target,
  CircleDot,
  Crown,
  ArrowRight
} from 'lucide-angular';

import {
  PredictionCategory
} from '../../../core/services/models/category.model';

@Component({
  selector: 'app-category-card',
  standalone: true,
  imports: [
    RouterLink,
    LucideAngularModule
  ],
  templateUrl: './category-card.component.html',
  styleUrl: './category-card.component.scss'
})
export class CategoryCard {

  readonly category =
    input.required<PredictionCategory>();

  readonly ArrowRight = ArrowRight;

  private readonly icons = {

    gift: Gift,

    target: Target,

    basketball: CircleDot,

    crown: Crown

  };

  readonly categoryIcon = computed(() => {

    const icon = this.category().icon;

    return this.icons[
      icon as keyof typeof this.icons
    ] ?? Gift;

  });

}
