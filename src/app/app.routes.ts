import { Routes } from '@angular/router';

import { connectionGuard } from './cores/remote-control/connection.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    canActivate: [connectionGuard],
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then((m) => m.routes),
  },
  {
    path: 'connection',
    loadChildren: () =>
      import('./features/connection/connection.routes').then((m) => m.routes),
  },
  {
    path: 'rclone',
    canActivate: [connectionGuard],
    loadChildren: () =>
      import('./features/functions/functions.routes').then((m) => m.routes),
  },
  {
    path: '**',
    loadComponent: () =>
      import('./cores/not-found/not-found.component').then(
        (m) => m.NotFoundComponent,
      ),
  },
];
