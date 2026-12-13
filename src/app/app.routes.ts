import { Routes } from '@angular/router';
import { guestGuard } from './core/services/guard/guest.guard';
import { authGuard } from './core/services/guard/auth.guard';

export const routes: Routes = [

  {
    path: '',
    loadComponent: () =>
      import('./pages/home/home.component')
        .then(m => m.Home),
    title: 'Kings Predictions | Daily Match Predictions'
  },

  {
    path: '',

    loadComponent: () =>
      import('./pages/home/home.component')
        .then(m => m.Home),

    title:
      'Kings Predictions | Daily Match Predictions'
  },

  {
    path: 'predictions',

    redirectTo: 'predictions/free',

    pathMatch: 'full'
  },

  {
    path: 'predictions/vip',
    redirectTo: 'vip',
    pathMatch: 'full'
  },
  {
    path: 'predictions/4',
    redirectTo: 'vip',
    pathMatch: 'full'
  },

  {
    path: 'predictions/:category',

    loadComponent: () =>
      import(
        './pages/predictions/predictions.component'
      ).then(m => m.Predictions),

    title:
      'Match Predictions | Kings Predictions'
  },
  {
    path: 'results',
  
    loadComponent: () =>
      import('./pages/results/results.component')
        .then(m => m.Results),
  
    title: 'Historical Results | Kings Predictions'
  },
  {
    path: 'login',

    canActivate: [guestGuard],

    loadComponent: () =>
      import('./pages/auth/login/login.component')
        .then(m => m.Login),

    title: 'Sign In | Kings Predictions'
  },
  {
    path: 'register',

    canActivate: [guestGuard],

    loadComponent: () =>
      import('./pages/auth/register/register.component')
        .then(m => m.Register),

    title: 'Create Account | Kings Predictions'
  },
  {
    path: 'forgot-password',

    canActivate: [guestGuard],

    loadComponent: () =>
      import(
        './pages/auth/forgot-password/forgot-password.component'
      ).then(m => m.ForgotPassword),

    title: 'Reset Password | Kings Predictions'
  },

  {
    path: 'account',
    canActivate: [authGuard],
  
    loadComponent: () =>
      import('./pages/account/account.component')
        .then(m => m.Account),
  
    title: 'My Account | Kings Predictions'
  },
  {
    path: 'payment-sandbox',
  
    canActivate: [authGuard],
  
    loadComponent: () =>
      import(
        './pages/payment-sandbox/payment-sandbox/payment-sandbox.component'
      ).then(m => m.PaymentSandbox),
  
    title: 'Payment Sandbox | Kings Predictions'
  },

  {
    path: 'checkout',
  
    canActivate: [authGuard],
  
    loadComponent: () =>
      import(
        './pages/payment-sandbox/payment-sandbox/payment-sandbox.component'
      ).then(m => m.PaymentSandbox),
  
    title: 'Secure Checkout | Kings Predictions'
  },

  {
    path: 'checkout',
    canActivate: [authGuard],
    loadComponent: () =>
      import(
        './pages/payment-sandbox/payment-sandbox/payment-sandbox.component'
      ).then(m => m.PaymentSandbox),
    title: 'Secure Checkout | Kings Predictions'
  },

  {
    path: 'payment/callback',
    loadComponent: () =>
      import(
        './pages/payment-callback/payment-callback.component'
      ).then(m => m.PaymentCallbackComponent),
    title: 'Payment Confirmation | Kings Predictions'
  },

  {
    path: 'vip',
    loadComponent: () =>
      import('./pages/vip/vip.component')
        .then(m => m.VipComponent),
    title: 'VIP Tips | Kings Predictions'
  },

  {
    path: '**',

    redirectTo: ''
  }


];