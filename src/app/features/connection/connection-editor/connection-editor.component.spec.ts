import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ConnectionEditorComponent } from './connection-editor.component';

describe('ConnectionEditorComponent', () => {
  let component: ConnectionEditorComponent;
  let fixture: ComponentFixture<ConnectionEditorComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConnectionEditorComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    fixture = TestBed.createComponent(ConnectionEditorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not call rclone when Connect is used with an empty address', async () => {
    const http = TestBed.inject(HttpTestingController);
    await component.connectButtonClicked();
    expect(component.connectionForm.controls.remoteAddress.touched).toBe(true);
    http.expectNone('/rc/noop');
    http.verify();
  });
});
