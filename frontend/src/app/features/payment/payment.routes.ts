import { Routes } from '@angular/router';

export const paymentRoutes: Routes = [
  {
    path: ':bookingId',
    loadComponent: () => import('./pages/payment.page').then(m => m.PaymentPage),
  },
];
