import { Component, OnInit, inject } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/FaqPageComponent
 * @description "FAQ" page: the translated frequently-asked-questions list.
 */

/**
 * @description Angular component rendering the FAQ accordion.
 * @summary Sets the document title through {@link SeoService} and renders the
 * `faq.items` translation array as native `<details>` disclosures. A non-array or
 * missing translation degrades to an empty list.
 * @class
 * @example
 * <app-faq-page></app-faq-page>
 */
@Component({
  selector: 'app-faq-page',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'faq.kicker' | translate }}</span>
        <h1 class="mt-8">{{ 'faq.title' | translate }}</h1>
        <p class="lead">{{ 'faq.description' | translate }}</p>
      </div>
    </header>
    <section class="section section--tight">
      <div class="container">
        <div class="faq">
          @for (item of items(); track item.q) {
            <details>
              <summary>{{ item.q }}</summary>
              <p>{{ item.a }}</p>
            </details>
          }
        </div>
      </div>
    </section>
  `,
})
export class FaqPageComponent implements OnInit {
  private readonly translate = inject(TranslateService);
  private readonly seo = inject(SeoService);

  /**
   * @description Sets the site document title.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('meta.site_title');
  }

  /**
   * @description Reads the translated FAQ items.
   * @returns {Object[]} The question/answer pairs (`q`, `a`), or an empty array
   * when the translation is not an array.
   */
  items(): { q: string; a: string }[] {
    const items = this.translate.instant('faq.items');
    return Array.isArray(items) ? items : [];
  }
}
