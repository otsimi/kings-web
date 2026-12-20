import { inject } from '@angular/core';

import {
  CanActivateFn,
  Router
} from '@angular/router';

import {
  isPaymentInitializationEnabled
} from '../constants/payment-environment.config';


// =============================================
// PAYMENT AVAILABILITY GUARD
// =============================================

export const paymentAvailabilityGuard: CanActivateFn = () => {

  const router = inject(Router);

  if (isPaymentInitializationEnabled()) {

    return true;

  }

  return router.createUrlTree(['/vip']);

};