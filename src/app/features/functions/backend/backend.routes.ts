import { Routes } from '@angular/router';
import { BackendComponent } from './backend.component';

export const routes: Routes = [
  { path: '', component: BackendComponent },
  {
    path: 'new',
    loadChildren: () =>
      import('./new-backend/new-backend.routes').then((m) => m.routes),
  },
];
