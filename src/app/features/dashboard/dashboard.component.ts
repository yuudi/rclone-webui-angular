import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';

import packageJson from '../../../../package.json';
import { environment } from '../../../environments/environment';

import { AsyncPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatAnchor } from '@angular/material/button';
import {
  MatCard,
  MatCardActions,
  MatCardContent,
  MatCardHeader,
  MatCardTitle,
} from '@angular/material/card';
import { MatFormField } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { RcloneVersionInfo, TransferStatus } from './dashboard.model';
import { DashboardService } from './dashboard.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatCardContent,
    MatCardActions,
    MatAnchor,
    RouterLink,
    MatFormField,
    MatInput,
    FormsModule,
    AsyncPipe,
  ],
})
export class DashboardComponent implements OnInit {
  backends?: string[] | null;
  goToPath = '';
  version?: RcloneVersionInfo;
  webUIVersion = packageJson.version;
  webUIEnv = environment.environment;
  stat$?: Observable<TransferStatus>;
  constructor(private dashboardService: DashboardService) {}
  async ngOnInit() {
    this.backends = (await this.dashboardService.getBackends()).remotes;
    this.version = await this.dashboardService.getVersion();
    this.stat$ = this.dashboardService.getStat();
  }
}
