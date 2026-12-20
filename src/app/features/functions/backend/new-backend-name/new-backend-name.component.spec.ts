import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';

import { NewBackendNameComponent } from './new-backend-name.component';

describe('NewBackendNameComponent', () => {
  let component: NewBackendNameComponent;
  let fixture: ComponentFixture<NewBackendNameComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [NewBackendNameComponent],
      providers: [{ provide: MAT_DIALOG_DATA, useValue: { occupiedList: [] } }],
    });
    fixture = TestBed.createComponent(NewBackendNameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
