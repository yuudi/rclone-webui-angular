import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';

import { CdkScrollable } from '@angular/cdk/scrolling';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';

@Component({
  selector: 'app-new-backend-name',
  templateUrl: './new-backend-name.component.html',
  styleUrls: ['./new-backend-name.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatDialogTitle,
    CdkScrollable,
    MatDialogContent,
    MatFormField,
    MatLabel,
    MatInput,
    FormsModule,
    MatHint,
    MatDialogActions,
    MatButton,
    MatDialogClose,
  ],
})
export class NewBackendNameComponent {
  newName = '';
  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { occupiedList: string[] },
  ) {}
}

// function uniqueNameValidator(nameList: string[]): ValidatorFn {
//   return (control: AbstractControl) => {
//     return nameList.includes(control.value) ? { nameExist: true } : null;
//   };
// }
