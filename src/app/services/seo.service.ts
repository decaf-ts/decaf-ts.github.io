import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';

/**
 * @module app/services/SeoService
 * @description Resolves translated page titles and applies them to the browser
 * document title, so each rev-4 page has a localized, route-specific title.
 */

/**
 * @description Sets the browser document title from a translation key.
 * @summary Injected in root. Each page calls {@link SeoService.set} in `ngOnInit`
 * with the key of its document title; the service resolves the key through the
 * i18n `TranslateService` (optionally with interpolation params) and only applies
 * a non-empty string result to the Angular `Title` service.
 * @class
 * @example
 * const seo = inject(SeoService);
 * seo.set('document.home');
 * seo.set('document.module', { module: 'Core' });
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly translate = inject(TranslateService);

  /**
   * @description Sets the document title from a translation key.
   * @param {string} titleKey - The i18n key of the page title.
   * @param {Record<string, unknown>} [params] - Optional interpolation params.
   * @returns {void}
   */
  set(titleKey: string, params?: Record<string, unknown>): void {
    this.translate.get(titleKey, params).subscribe((value) => {
      if (typeof value === 'string' && value) this.title.setTitle(value);
    });
  }
}
