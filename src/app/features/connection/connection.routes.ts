import { Routes } from '@angular/router';

import { ConnectionEditorComponent } from './connection-editor/connection-editor.component';
import { ConnectionComponent } from './connection.component';

export const routes: Routes = [
  {
    path: '',
    component: ConnectionComponent,
    pathMatch: 'full',
  },
  {
    path: 'new',
    component: ConnectionEditorComponent,
  },
];
