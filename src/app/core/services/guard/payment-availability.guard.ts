import { inject } from '@angular/core';

import {
  CanActivateFn,
  Router
} from '@angular/router';

import {
  environment
} from '../../../../environments/environment';

export const paymentAvailabilityGuard: CanActivateFn = () => {

  const router = inject(Router);

  const paymentsAvailable =

    !environment.production &&

    environment.payment.sandboxEnabled &&

    environment.payment.mode === 'test';

  return paymentsAvailable
    ? true
    : router.createUrlTree(['/vip']);

};