import { Routes } from '@angular/router';
import { guestGuard } from './core/services/guard/guest.guard';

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
    path: '**',

    redirectTo: ''
  }


];