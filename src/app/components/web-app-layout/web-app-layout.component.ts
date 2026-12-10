import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { SiteNavComponent } from '../site-nav/site-nav.component';
import { SiteFooterComponent } from '../site-footer/site-footer.component';

/**
 * @module app/components/WebAppLayoutComponent
 * @description Root layout shell: the persistent navigation, the routed `<main>`
 * outlet and the persistent footer.
 */

/**
 * @description Angular component rendering the app shell around the router outlet.
 * @summary On init it resolves the initial locale from, in order, the `?lang=`
 * query parameter, the persisted `site-locale` value, or the browser language, and
 * applies it through the `TranslateService`. Reads of `localStorage` are guarded so
 * a blocked storage API cannot break startup.
 * @class
 * @example
 * <app-web-app-layout></app-web-app-layout>
 */
@Component({
  selector: 'app-web-app-layout',
  standalone: true,
  imports: [RouterOutlet, SiteNavComponent, SiteFooterComponent],
  template: `
    <app-site-nav></app-site-nav>
    <main id="main">
      <router-outlet></router-outlet>
    </main>
    <app-site-footer></app-site-footer>
  `,
})
export class WebAppLayoutComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  /**
   * @description Resolves and applies the initial locale.
   * @summary Precedence: explicit `?lang=` (one of the four supported codes),
   * persisted `site-locale` (collapsed to `pt_pt`/`en_us`), then browser language
   * (`pt` maps to `pt_pt`, otherwise `en_us`).
   * @returns {void}
   */
  ngOnInit(): void {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('lang');
    // eslint-disable-next-line no-useless-assignment
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem('site-locale');
    } catch {
      stored = null;
    }
    const browserPt = navigator.language?.toLowerCase().startsWith('pt');
    const locale =
      fromUrl === 'pt_pt' || fromUrl === 'pt_br' || fromUrl === 'en_us' || fromUrl === 'en_en'
        ? fromUrl
        : stored === 'pt_pt' || stored === 'pt_br'
          ? 'pt_pt'
          : stored === 'en_us' || stored === 'en_en'
            ? 'en_us'
            : browserPt
              ? 'pt_pt'
              : 'en_us';
    this.translate.use(locale);
  }
}
