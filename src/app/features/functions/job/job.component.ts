import { ChangeDetectionStrategy, Component } from '@angular/core';

import { AsyncPipe } from '@angular/common';
import { MatIconButton } from '@angular/material/button';
import { MatCard } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import {
  MatDivider,
  MatList,
  MatListItem,
  MatListItemLine,
} from '@angular/material/list';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { JobService } from './job.service';

@Component({
  selector: 'app-job',
  templateUrl: './job.component.html',
  styleUrls: ['./job.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatCard,
    MatList,
    MatListItem,
    MatListItemLine,
    MatIcon,
    MatIconButton,
    MatTooltip,
    MatMenuTrigger,
    MatMenu,
    MatMenuItem,
    MatDivider,
    AsyncPipe,
  ],
})
export class JobComponent {
  jobs$ = this.jobService.getJobs();
  constructor(private jobService: JobService) {}

  removeJob(jobId: number) {
    this.jobService.removeJob(jobId);
  }

  killJob(jobId: number) {
    this.jobService.killJob(jobId);
  }

  removeFinishedJobs() {
    this.jobService.removeFinishedJobs();
  }
}
