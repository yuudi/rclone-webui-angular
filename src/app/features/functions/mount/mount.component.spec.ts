import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MountService } from './mount.service';

import { MountComponent } from './mount.component';

describe('MountComponent', () => {
  let component: MountComponent;
  let fixture: ComponentFixture<MountComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MountComponent],
      providers: [
        {
          provide: MountService,
          useValue: {
            getOsType: async () => 'linux',
            getMountSettings: () => of([]),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(MountComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
