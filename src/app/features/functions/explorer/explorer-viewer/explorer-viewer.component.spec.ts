import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ExplorerService } from '../explorer.service';

import { ExplorerViewerComponent } from './explorer-viewer.component';

describe('ExplorerViewerComponent', () => {
  let component: ExplorerViewerComponent;
  let fixture: ComponentFixture<ExplorerViewerComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ExplorerViewerComponent],
      providers: [
        {
          provide: ExplorerService,
          useValue: { listChildren: async () => [] },
        },
      ],
    });
    fixture = TestBed.createComponent(ExplorerViewerComponent);
    fixture.componentRef.setInput('backend', '');
    fixture.componentRef.setInput('path', '');
    fixture.componentRef.setInput('actions', {});
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
