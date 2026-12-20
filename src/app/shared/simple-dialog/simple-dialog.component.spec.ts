import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { SimpleDialogComponent } from './simple-dialog.component';

describe('SimpleDialogComponent', () => {
  let component: SimpleDialogComponent<string>;
  let fixture: ComponentFixture<SimpleDialogComponent<string>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SimpleDialogComponent],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: { title: 'Title', message: 'Message', actions: [] },
        },
      ],
    });
    fixture = TestBed.createComponent(SimpleDialogComponent<string>);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
