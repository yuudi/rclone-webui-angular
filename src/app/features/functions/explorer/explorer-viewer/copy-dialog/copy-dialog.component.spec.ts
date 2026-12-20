import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';

import { CopyDialogComponent } from './copy-dialog.component';

describe('CopyDialogComponent', () => {
  let component: CopyDialogComponent;
  let fixture: ComponentFixture<CopyDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CopyDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { content: 'file.txt' } },
      ],
    });
    fixture = TestBed.createComponent(CopyDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
