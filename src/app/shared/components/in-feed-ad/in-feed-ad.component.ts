
import { Component } from '@angular/core';

import {
  AdContainerComponent
} from '../ad-container/ad-container.component';


// =============================================
// IN-FEED ADVERTISEMENT COMPONENT
// =============================================

@Component({

  selector: 'app-in-feed-ad',

  standalone: true,

  imports: [
    AdContainerComponent
  ],

  templateUrl: './in-feed-ad.component.html',

  styleUrl: './in-feed-ad.component.scss'

})
export class InFeedAd {}
