import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BackendService } from './backend.service';

import { BackendComponent } from './backend.component';

describe('BackendComponent', () => {
  let component: BackendComponent;
  let fixture: ComponentFixture<BackendComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BackendComponent],
      providers: [
        {
          provide: BackendService,
          useValue: { getBackends: async () => ({}) },
        },
      ],
    });
    fixture = TestBed.createComponent(BackendComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
