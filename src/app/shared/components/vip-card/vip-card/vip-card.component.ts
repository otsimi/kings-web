import { Component } from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  LucideAngularModule,
  Crown,
  CircleCheck,
  ArrowRight
} from 'lucide-angular';

@Component({
  selector: 'app-vip-card',
  standalone: true,
  imports: [
    RouterLink,
    LucideAngularModule
  ],
  templateUrl: './vip-card.component.html',
  styleUrl: './vip-card.component.scss'
})
export class VipCard {

  readonly Crown = Crown;

  readonly CircleCheck = CircleCheck;

  readonly ArrowRight = ArrowRight;

  readonly price = '2.00';

  readonly features = [

    'Premium match predictions',

    '24-hour access',

    'One-time payment',

    'Ad-free VIP section'

  ];

}