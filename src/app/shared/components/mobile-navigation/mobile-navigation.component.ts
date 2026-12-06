import {
  Component,
  DestroyRef,
  inject,
  signal
} from '@angular/core';

import {
  Router,
  RouterLink,
  NavigationEnd
} from '@angular/router';

import {
  LucideAngularModule,
  House,
  List,
  History,
  Crown,
  Mail
} from 'lucide-angular';

import { filter } from 'rxjs';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
  MOBILE_NAVIGATION,
  NavigationItem
} from '../../../core/services/constants/navigation';

@Component({
  selector: 'app-mobile-navigation',
  standalone: true,
  imports: [
    RouterLink,
    LucideAngularModule
  ],
  templateUrl: './mobile-navigation.component.html',
  styleUrl: './mobile-navigation.component.scss'
})
export class MobileNavigation {

  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly navigation = MOBILE_NAVIGATION;

  readonly currentUrl = signal(this.router.url);

  readonly icons = {
    house: House,
    list: List,
    history: History,
    crown: Crown,
    mail: Mail
  };

  constructor() {

    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(event => {

        this.currentUrl.set(
          event.urlAfterRedirects
        );

      });
  }

  getIcon(name: string) {

    return this.icons[
      name as keyof typeof this.icons
    ] ?? House;
  }

  isActive(item: NavigationItem): boolean {

    const url = this.currentUrl()
      .split('?')[0]
      .split('#')[0];

    if (item.route === '/') {

      return url === '/';
    }

    if (item.route === '/predictions/free') {

      return url.startsWith('/predictions/');
    }

    return url === item.route ||
      url.startsWith(`${item.route}/`);
  }
}
