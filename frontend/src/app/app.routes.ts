import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/tabs/tabs.routes').then(m => m.tabsRoutes),
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.authRoutes),
  },
  {
    path: 'provider/:id',
    loadComponent: () =>
      import('./features/provider/pages/provider-detail.page').then(m => m.ProviderDetailPage),
  },
  {
    path: 'booking/new',
    loadComponent: () =>
      import('./features/booking/pages/new-booking.page').then(m => m.NewBookingPage),
  },
  {
    path: 'payment/:bookingId',
    loadComponent: () =>
      import('./features/payment/pages/payment.page').then(m => m.PaymentPage),
  },
];
