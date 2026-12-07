
import { Component } from '@angular/core';

import {
  LucideAngularModule,
  Image
} from 'lucide-angular';

@Component({
  selector: 'app-sidebar-ad',
  standalone: true,
  imports: [
    LucideAngularModule
  ],
  templateUrl: './sidebar-ad.component.html',
  styleUrl: './sidebar-ad.component.scss'
})
export class SidebarAd {

  readonly Image = Image;

}
