import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/NotFoundPageComponent
 * @description Wildcard 404 page for unmatched routes.
 */

/**
 * @description Angular component rendering the 404 page.
 * @summary Sets the "not found" document title through {@link SeoService} and
 * renders the translated 404 copy with a home link.
 * @class
 * @example
 * <app-not-found-page></app-not-found-page>
 */
@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <section class="section">
      <div class="container">
        <span class="eyebrow">404</span>
        <h1 class="h1 mt-8">{{ 'not_found.title' | translate }}</h1>
        <p class="lead mt-16">{{ 'not_found.description' | translate }}</p>
        <a class="btn mt-24" routerLink="/">{{ 'not_found.cta' | translate }}</a>
      </div>
    </section>
  `,
})
export class NotFoundPageComponent implements OnInit {
  private readonly seo = inject(SeoService);
  /**
   * @description Sets the 404 document title.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('document.not_found');
  }
}
