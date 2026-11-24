import { Routes } from '@angular/router';

export const bookingRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/booking-list.page').then(m => m.BookingListPage),
  },
  {
    path: 'new',
    loadComponent: () => import('./pages/new-booking.page').then(m => m.NewBookingPage),
  },
];
