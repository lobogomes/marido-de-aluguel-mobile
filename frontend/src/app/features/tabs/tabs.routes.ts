import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

export const tabsRoutes: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      {
        path: 'home',
        loadComponent: () =>
          import('../home/pages/home.page').then(m => m.HomePage),
      },
      {
        path: 'search',
        loadComponent: () =>
          import('../search/pages/search.page').then(m => m.SearchPage),
      },
      {
        path: 'bookings',
        loadComponent: () =>
          import('../booking/pages/booking-list.page').then(m => m.BookingListPage),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('../profile/pages/profile.page').then(m => m.ProfilePage),
      },
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
    ],
  },
];
