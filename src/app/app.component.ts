
import { Component, inject } from '@angular/core';

import { RouterOutlet } from '@angular/router';

import { Header } from './shared/components/header/header.component';

import { Footer } from './shared/components/footer/footer.component';

import { MobileNavigation } from './shared/components/mobile-navigation/mobile-navigation.component';

import { VipEntitlementService } from './core/services/vip-entitlement.service';

@Component({
  selector: 'app-root',

  standalone: true,

  imports: [
    RouterOutlet,
    Header,
    Footer,
    MobileNavigation
  ],

  templateUrl: './app.component.html',

  styleUrl: './app.component.scss'
})
export class App {

  // ==========================================
  // VIP ENTITLEMENT INITIALIZATION
  // ==========================================

  readonly vipEntitlementService =
    inject(VipEntitlementService);

}
