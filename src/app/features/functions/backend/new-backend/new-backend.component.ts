import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import {
  FormControl,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';

import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AsyncPipe } from '@angular/common';
import {
  MatAutocomplete,
  MatAutocompleteTrigger,
} from '@angular/material/autocomplete';
import { MatButton, MatIconButton } from '@angular/material/button';
import {
  MatCard,
  MatCardActions,
  MatCardContent,
} from '@angular/material/card';
import {
  MatFormField,
  MatLabel,
  MatSuffix,
} from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import {
  MatDivider,
  MatListItemLine,
  MatListItemTitle,
  MatListOption,
  MatSelectionList,
} from '@angular/material/list';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatOption } from '@angular/material/select';
import {
  MatStep,
  MatStepContent,
  MatStepLabel,
  MatStepper,
  MatStepperNext,
} from '@angular/material/stepper';
import { ConnectionService } from 'src/app/cores/remote-control/connection.service';
import { AppStorageService } from 'src/app/cores/storage';
import { SearchPipe } from 'src/app/shared/search.pipe';
import { SimpleDialogComponent } from 'src/app/shared/simple-dialog/simple-dialog.component';
import { AppProvider } from './new-backend.model';
import { NewBackendService } from './new-backend.service';

@Component({
  selector: 'app-new-backend',
  templateUrl: './new-backend.component.html',
  styleUrls: ['./new-backend.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatCard,
    MatStepper,
    MatStep,
    MatStepLabel,
    MatFormField,
    MatLabel,
    MatInput,
    FormsModule,
    MatIconButton,
    MatSuffix,
    MatIcon,
    MatCardContent,
    MatSelectionList,
    MatListOption,
    MatListItemTitle,
    MatListItemLine,
    MatButton,
    MatStepperNext,
    MatStepContent,
    MatCardActions,
    MatDivider,
    MatAutocompleteTrigger,
    MatAutocomplete,
    MatOption,
    ReactiveFormsModule,
    MatProgressSpinner,
    AsyncPipe,
    SearchPipe,
  ],
})
export class NewBackendComponent implements OnInit {
  stepperSelectedIndex = 0;
  providers?: Promise<AppProvider[]>;
  newBackendName = new FormControl('', [
    Validators.required,
    Validators.min(2),
    Validators.pattern('^[a-zA-Z0-9_-]*$'),
  ]);
  providerSelected?: AppProvider;
  providerSearchString = '';
  providerOptions: { [key: string]: string } = {};
  providerNeedAuth = false;
  showAdvancedOptions = false;
  requiredFieldHint = false;
  requiredFieldHintStorage;
  waitingForBackend = false;
  constructor(
    private router: Router,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private appStorageService: AppStorageService,
    private newBackendService: NewBackendService,
    private connectionService: ConnectionService,
  ) {
    this.requiredFieldHintStorage = this.appStorageService.getItem(
      'NewBackendRequiredFieldHint',
      () => true,
    );
  }

  ngOnInit(): void {
    this.providers = this.newBackendService.getProviders();
    (async () => {
      this.requiredFieldHint = await this.requiredFieldHintStorage.get();
    })();
  }

  hintDismissClicked() {
    this.requiredFieldHintStorage.set(false);
    this.requiredFieldHint = false;
  }

  providerSelectedChanged(provider?: AppProvider) {
    if (!provider) return;

    this.providerSelected = provider;
    this.resetProviderOptions();
    this.providerNeedAuth = provider.Options.some(
      (option) => option.Name === 'token',
    );
  }

  providerSelectedConfirmed() {
    // warn if it is a remote backend and need auth
    const address = this.connectionService.getActiveConnection()?.remoteAddress;
    if (!address) {
      throw new Error('No active connection');
    }
    const hostname = new URL(address).hostname;
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '[::1]'
    ) {
      return;
    }

    if (this.providerSelected === undefined) {
      throw new Error('No provider selected');
    }
    const needAuth = this.providerSelected.Options.some(
      (option) => option.Name === 'token',
    );
    if (!needAuth) {
      return;
    }

    // warn user
    const enum action {
      back,
      continue,
    }
    this.dialog
      .open(SimpleDialogComponent, {
        data: {
          title: $localize`Warning`,
          message: $localize`This provider requires authentication. Because you are using a remote backend, automatic authentication (OAuth) is not possible for you. You may need to authorize on local rclone instance and copy the token to the backend.`,
          actions: [
            { label: $localize`Go back`, value: action.back },
            { label: $localize`Continue Anyway`, value: action.continue },
          ],
        },
      })
      .afterClosed()
      .subscribe((result) => {
        if (result !== action.continue) {
          this.providerSelected = undefined;
          this.stepperSelectedIndex = 0;
        }
      });
  }

  resetProviderOptions() {
    if (!this.providerSelected) {
      return;
    }
    this.providerOptions = Object.fromEntries(
      this.providerSelected.Options.map((option) => [
        option.Name,
        option.DefaultStr,
      ]),
    );
  }

  async saveClicked() {
    const options = Object.fromEntries(
      Object.entries(this.providerOptions).filter(([, value]) => value !== ''),
    );
    if (this.providerNeedAuth && !options['token']) {
      options['token'] = '';
    }
    const name = this.newBackendName.value;
    if (!name) {
      console.error('No name provided');
      return;
    }
    const backend = this.providerSelected?.Name;
    if (!backend) {
      console.error('No backend selected');
      return;
    }
    this.waitingForBackend = true;
    try {
      await this.newBackendService.createBackend(name, backend, options);
      this.router.navigate(['rclone', 'drive']);
    } catch (err) {
      this.snackBar.open(
        $localize`Error creating backend: ` + (err as Error).message,
        $localize`Dismiss`,
      );
      this.waitingForBackend = false;
    }
  }
}
