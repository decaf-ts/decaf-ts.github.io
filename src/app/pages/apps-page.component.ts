import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { AppItem, ContentService, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/AppsPageComponent
 * @description "Apps" page: the reference applications built on decaf-ts, shown as
 * an on-hold/coming-soon grid.
 */

/**
 * @description Angular component rendering the reference applications grid.
 * @summary Loads the site config and the `apps.json` items through
 * {@link ContentService}, then renders each app's localized tagline, description,
 * module chips and repository link. The document title is set via
 * {@link SeoService}.
 * @class
 * @example
 * <app-apps-page></app-apps-page>
 */
@Component({
  selector: 'app-apps-page',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'apps.kicker' | translate }}</span>
        <h1 class="mt-8">{{ 'apps.title' | translate }}</h1>
        <p class="lead">{{ 'apps.subtitle' | translate }}</p>
        <p class="module-count mt-16">{{ 'apps.coming_soon' | translate }}</p>
      </div>
    </header>
    <section class="section section--tight">
      <div class="container grid grid-3">
        @for (app of apps; track app.id) {
          <article class="card">
            <div class="between wrap">
              <h2 class="h4">{{ app.name }}</h2>
              <span class="badge">{{ content.locale(site?.labels?.onHold) }}</span>
            </div>
            <p class="muted mt-16">{{ content.locale(app.tagline) }}</p>
            <p class="muted mt-8">{{ content.locale(app.description) }}</p>
            @if (app.modules?.length) {
              <div class="row mt-16">
                @for (mod of app.modules; track mod) {
                  <span class="chip mono">{{ mod }}</span>
                }
              </div>
            }
            @if (app.repo) {
              <a class="link mt-16" [href]="app.repo" target="_blank" rel="noopener noreferrer">{{ 'apps.view_code' | translate }}</a>
            }
          </article>
        }
      </div>
    </section>
  `,
})
export class AppsPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;
  /** @description The reference applications listed on the page. */
  apps: AppItem[] = [];

  /**
   * @description Sets the page title and subscribes to the site and apps streams.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('apps.document_title');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.content.apps.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((apps) => (this.apps = apps));
  }
}
