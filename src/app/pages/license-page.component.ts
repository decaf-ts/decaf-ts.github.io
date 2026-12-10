import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ContentService, PlansData, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/LicensePageComponent
 * @description "License" page: the free (MPL-2.0) vs commercial (`with-ai`) plan
 * tracks, the licence facts and the legal terms.
 */

/**
 * @description Angular component rendering the licence/plan tracks.
 * @summary Loads the site config and the `plans.json` tracks through
 * {@link ContentService} and renders each track with its licence, label,
 * description and call to action, plus the facts list and the terms block. The
 * document title is set via {@link SeoService}.
 * @class
 * @example
 * <app-license-page></app-license-page>
 */
@Component({
  selector: 'app-license-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ content.locale(site?.labels?.license) }}</span>
        <h1 class="mt-8">{{ content.locale(site?.uiText?.licenseTitle) || ('nav.pricing' | translate) }}</h1>
        <p class="lead">{{ content.locale(plans?.intro) }}</p>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container grid grid-3">
        @for (track of plans?.tracks; track track.id) {
          <article class="card">
            <div class="between wrap">
              <h2 class="h4">{{ content.locale(track.name) }}</h2>
              <span class="badge" [class.badge--ai]="track.id === 'with-ai'">{{ content.locale(track.label) }}</span>
            </div>
            <p class="mono faint mt-16">{{ content.locale(track.license) }}</p>
            <p class="muted mt-8">{{ content.locale(track.description) }}</p>
            <a class="btn btn--secondary btn--sm mt-24" [routerLink]="track.href">{{ content.locale(track.cta) }}</a>
          </article>
        }
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container">
        <h2 class="h2">{{ content.locale(site?.uiText?.licenseFacts) }}</h2>
        <div class="row-list mt-24">
          @for (fact of plans?.facts; track $index) {
            <div class="row-item">
              <span class="eyebrow">{{ content.locale(fact.label) }}</span>
              <strong>{{ content.locale(fact.value) }}</strong>
              <span></span>
            </div>
          }
        </div>
        <div class="card mt-32" id="terms">
          <h3 class="h4">{{ content.locale(site?.uiText?.terms) }}</h3>
          <p class="muted mt-8">{{ content.locale(site?.uiText?.termsBody) }}</p>
          <p class="form__note mt-16">{{ content.locale(plans?.disclaimer) }}</p>
        </div>
      </div>
    </section>
  `,
})
export class LicensePageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  /** @description The licence/plan tracks, once loaded. */
  plans?: PlansData;
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;

  /**
   * @description Sets the page title and subscribes to the site and plans streams.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('document.pricing');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.content.plans.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((plans) => (this.plans = plans));
  }
}
