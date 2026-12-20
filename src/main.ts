/// <reference types="@angular/localize" />

import { provideHttpClient } from '@angular/common/http';
import { isDevMode, provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import {
  NoPreloading,
  PreloadAllModules,
  provideRouter,
  withHashLocation,
  withPreloading,
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { environment } from './environments/environment';

bootstrapApplication(AppComponent, {
  providers: [
    provideZoneChangeDetection(),
    provideHttpClient(),
    provideAnimations(),
    provideRouter(
      routes,
      withHashLocation(),
      withPreloading(environment.prefetch ? PreloadAllModules : NoPreloading),
    ),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode() && environment.useServiceWorker,
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
}).catch((error) => console.error(error));
