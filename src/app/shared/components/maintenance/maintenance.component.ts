import {
  Component,
  computed,
  inject
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  LucideAngularModule,
  Wrench,
  RefreshCw,
  Headset,
  Clock,
  ShieldCheck
} from 'lucide-angular';

import { AppSettingsService } from
  '../../../core/services/app-settings.service';


@Component({

  selector: 'app-maintenance',

  standalone: true,

  imports: [
    RouterLink,
    LucideAngularModule
  ],

  templateUrl: './maintenance.component.html',

  styleUrl: './maintenance.component.scss'

})
export class MaintenanceComponent {

  private readonly appSettingsService =
    inject(AppSettingsService);


  // ==========================================
  // ICONS
  // ==========================================

  readonly Wrench = Wrench;

  readonly RefreshCw = RefreshCw;

  readonly Headset = Headset;

  readonly Clock = Clock;

  readonly ShieldCheck = ShieldCheck;


  // ==========================================
  // MAINTENANCE MESSAGE
  // ==========================================

  readonly maintenanceMessage = computed(() => {

    const message =
      this.appSettingsService.maintenanceMessage().trim();

    return message ||

      'Kings Predictions is currently undergoing maintenance. Please check back shortly.';

  });


  // ==========================================
  // REFRESH APPLICATION
  // ==========================================

  checkAvailability(): void {

    window.location.reload();

  }

}
