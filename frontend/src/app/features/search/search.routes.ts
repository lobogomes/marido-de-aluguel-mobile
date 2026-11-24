import { Routes } from '@angular/router';

export const searchRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/search.page').then(m => m.SearchPage),
  },
];
