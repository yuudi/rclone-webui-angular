import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BackendService } from '../backend/backend.service';
import { ExplorerService } from './explorer.service';

import { ExplorerComponent } from './explorer.component';

describe('ExplorerComponent', () => {
  let component: ExplorerComponent;
  let fixture: ComponentFixture<ExplorerComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ExplorerComponent],
      providers: [
        { provide: BackendService, useValue: { listBackends: async () => [] } },
        {
          provide: ExplorerService,
          useValue: { getOsType: async () => 'linux' },
        },
      ],
    });
    fixture = TestBed.createComponent(ExplorerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
