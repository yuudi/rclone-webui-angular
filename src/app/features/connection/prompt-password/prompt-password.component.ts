import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import {
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import {
  Connection,
  ConnectionService,
  NoAuthentication,
} from 'src/app/cores/remote-control/connection.service';

@Component({
  templateUrl: './prompt-password.component.html',
  styleUrls: ['./prompt-password.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatDialogTitle,
    FormsModule,
    CdkScrollable,
    MatDialogContent,
    ReactiveFormsModule,
    MatCheckbox,
    MatFormField,
    MatLabel,
    MatInput,
    MatDialogActions,
    MatButton,
    MatDialogClose,
  ],
})
export class PromptPasswordComponent {
  authenticationForm = this.fb.nonNullable.group({
    notProtected: [false],
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
    remember: [false],
  });

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private snackBar: MatSnackBar,
    private connectionService: ConnectionService,
    @Inject(MAT_DIALOG_DATA) private data: Connection,
  ) {}

  async connectClicked() {
    if (this.authenticationForm.invalid) {
      return;
    }
    const { notProtected, username, password, remember } =
      this.authenticationForm.getRawValue();
    let credentials;
    if (notProtected) {
      credentials = NoAuthentication;
    } else {
      credentials = {
        username,
        password,
      };
    }

    try {
      if (remember) {
        await this.connectionService.updateConnection(
          this.data.id,
          {},
          credentials,
        );
      }

      await this.connectionService.activateConnection(
        this.data.id,
        credentials,
      );

      this.router.navigate(['/dashboard']);
    } catch (err) {
      this.snackBar.open((err as Error).message, $localize`Dismiss`);
    }
  }
}
