import { Routes } from '@angular/router';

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
  }

];