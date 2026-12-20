import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NewBackendService } from './new-backend.service';

import { NewBackendComponent } from './new-backend.component';

describe('NewBackendComponent', () => {
  let component: NewBackendComponent;
  let fixture: ComponentFixture<NewBackendComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [NewBackendComponent],
      providers: [
        {
          provide: NewBackendService,
          useValue: { getProviders: async () => [] },
        },
      ],
    });
    fixture = TestBed.createComponent(NewBackendComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
