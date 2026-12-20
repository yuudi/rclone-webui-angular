import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BackendInfoComponent } from './backend-info.component';

describe('BackendInfoComponent', () => {
  let component: BackendInfoComponent;
  let fixture: ComponentFixture<BackendInfoComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BackendInfoComponent],
    });
    fixture = TestBed.createComponent(BackendInfoComponent);
    fixture.componentRef.setInput('backendName', 'local');
    fixture.componentRef.setInput('backend', { type: 'local' });
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
