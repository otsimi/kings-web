import { Component } from '@angular/core';

import {
  AdContainerComponent
} from '../ad-container/ad-container.component';


// =============================================
// BANNER ADVERTISEMENT COMPONENT
// =============================================

@Component({
  selector: 'app-banner-ad',
  standalone: true,
  imports: [
    AdContainerComponent
  ],
  templateUrl: './banner-ad.component.html',
  styleUrl: './banner-ad.component.scss'
})
export class BannerAd {}