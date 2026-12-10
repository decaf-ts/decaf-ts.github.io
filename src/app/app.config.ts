import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { provideDecafI18nConfig } from '@decaf-ts/for-angular';
import { routes } from './app.routes';

/**
 * @module app/app.config
 * @description Root application configuration: the Ionic, HTTP, change-detection,
 * router and decaf i18n providers merged into the bootstrap call.
 */

/**
 * @description The root Angular application configuration.
 * @summary Registers Ionic in Material mode, the `HttpClient`, zone-based change
 * detection with event coalescing, the router with {@link routes}, and the decaf
 * i18n setup (fallback and initial language `en_en`, assets served from
 * `./assets/i18n/` with a `.json` suffix).
 * @constant
 * @type {ApplicationConfig}
 * @memberOf module:app/app.config
 */
export const AppConfig: ApplicationConfig = {
  providers: [
    provideIonicAngular({ mode: 'md' }),
    provideHttpClient(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideDecafI18nConfig(
      {
        fallbackLang: 'en_en',
        lang: 'en_en',
      },
      [{ prefix: './assets/i18n/', suffix: '.json' }]
    ),
  ],
};
