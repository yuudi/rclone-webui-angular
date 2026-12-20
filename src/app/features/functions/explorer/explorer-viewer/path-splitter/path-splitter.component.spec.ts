import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PathSplitterComponent } from './path-splitter.component';

describe('PathSplitterComponent', () => {
  let component: PathSplitterComponent;
  let fixture: ComponentFixture<PathSplitterComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PathSplitterComponent],
    });
    fixture = TestBed.createComponent(PathSplitterComponent);
    fixture.componentRef.setInput('backend', '');
    fixture.componentRef.setInput('path', '');
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
