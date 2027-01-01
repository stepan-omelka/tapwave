import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // A static host has no file at /play/3, so there the route stays behind the #.
      ...(environment.standalone ? [withHashLocation()] : []),
    ),
    provideHttpClient(withFetch(), withInterceptors(environment.interceptors)),
  ],
};
