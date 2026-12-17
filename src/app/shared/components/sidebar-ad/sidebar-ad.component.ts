import { Component } from '@angular/core';

import {
  AdContainerComponent
} from '../ad-container/ad-container.component';

@Component({

  selector: 'app-sidebar-ad',

  standalone: true,

  imports: [
    AdContainerComponent
  ],

  templateUrl: './sidebar-ad.component.html',

  styleUrl: './sidebar-ad.component.scss'

})
export class SidebarAd {}
