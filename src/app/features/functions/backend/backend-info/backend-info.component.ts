import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';

import { MatButton } from '@angular/material/button';
import {
  MatCard,
  MatCardActions,
  MatCardContent,
  MatCardSubtitle,
  MatCardTitle,
} from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { BytesPipeStandalone } from '../../../../shared/bytes.pipe';
import { Backend, BackendUsage } from '../backend.model';

@Component({
  selector: 'app-backend-info[backendName][backend]',
  templateUrl: './backend-info.component.html',
  styleUrls: ['./backend-info.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatCard,
    MatCardTitle,
    MatCardSubtitle,
    MatCardContent,
    MatProgressSpinner,
    MatCardActions,
    MatButton,
    MatIcon,
    MatMenuTrigger,
    MatMenu,
    MatMenuItem,
    BytesPipeStandalone,
  ],
})
export class BackendInfoComponent {
  @Input() backendName!: string;
  @Input() backend!: Backend;
  @Input() usage?: BackendUsage | null;
  @Output() browse = new EventEmitter();
  @Output() rename = new EventEmitter();
  @Output() duplicate = new EventEmitter();
  @Output() delete = new EventEmitter();
}
