import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';

import { NewMountDialogComponent } from './new-mount-dialog.component';

describe('NewMountDialogComponent', () => {
  let component: NewMountDialogComponent;
  let fixture: ComponentFixture<NewMountDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [NewMountDialogComponent],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: { osType: 'linux', fsOptions: [] },
        },
      ],
    });
    fixture = TestBed.createComponent(NewMountDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
