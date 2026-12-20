import { Routes } from '@angular/router';

import { FunctionsComponent } from './functions.component';
import { isElectronGuard } from './is-electron.guard';

export const routes: Routes = [
  { path: '', component: FunctionsComponent, pathMatch: 'full' },
  {
    path: 'drive',
    loadChildren: () =>
      import('./backend/backend.routes').then((m) => m.routes),
  },
  {
    path: 'explore',
    loadChildren: () =>
      import('./explorer/explorer.routes').then((m) => m.routes),
  },
  {
    path: 'mount',
    loadChildren: () => import('./mount/mount.routes').then((m) => m.routes),
  },
  {
    path: 'job',
    loadChildren: () => import('./job/job.routes').then((m) => m.routes),
  },
  {
    path: 'cron',
    loadChildren: () => import('./cron/cron.routes').then((m) => m.routes),
    canActivate: [isElectronGuard],
  },
];
