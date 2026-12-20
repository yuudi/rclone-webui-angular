import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CronService } from './cron.service';

import { CronComponent } from './cron.component';

describe('CronComponent', () => {
  let component: CronComponent;
  let fixture: ComponentFixture<CronComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CronComponent],
      providers: [
        {
          provide: CronService,
          useValue: { getSchedular: () => ({ getTasks: async () => [] }) },
        },
      ],
    });
    fixture = TestBed.createComponent(CronComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
