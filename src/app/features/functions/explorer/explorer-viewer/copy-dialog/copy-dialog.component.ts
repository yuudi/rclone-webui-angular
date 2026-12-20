import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';

import { CdkCopyToClipboard } from '@angular/cdk/clipboard';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatFormField } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';

@Component({
  selector: 'app-copy-dialog',
  templateUrl: './copy-dialog.component.html',
  styleUrls: ['./copy-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatDialogTitle,
    CdkScrollable,
    MatDialogContent,
    MatFormField,
    MatInput,
    CdkTextareaAutosize,
    MatButton,
    CdkCopyToClipboard,
    MatDialogActions,
    MatDialogClose,
  ],
})
export class CopyDialogComponent {
  constructor(
    @Inject(MAT_DIALOG_DATA)
    public data: {
      content: string;
    },
  ) {}
}
