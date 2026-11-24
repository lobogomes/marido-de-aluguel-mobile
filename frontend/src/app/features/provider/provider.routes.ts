import { Routes } from '@angular/router';

export const providerRoutes: Routes = [
  {
    path: ':id',
    loadComponent: () => import('./pages/provider-detail.page').then(m => m.ProviderDetailPage),
  },
];
