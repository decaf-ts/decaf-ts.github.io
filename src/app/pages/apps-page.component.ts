import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AppItem, ContentService, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/AppsPageComponent
 * @description "Apps" page: the reference applications built on decaf-ts, each
 * linking to its dedicated `/apps/:id` showcase.
 */

/**
 * @description Angular component rendering the reference applications grid.
 * @summary Loads the site config and the `apps.json` items through
 * {@link ContentService}, then renders each app's localized tagline, description,
 * evidence label, module chips and repository link, plus a link to its full
 * showcase page. The document title is set via {@link SeoService}.
 * @class
 * @example
 * <app-apps-page></app-apps-page>
 */
@Component({
  selector: 'app-apps-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'apps.kicker' | translate }}</span>
        <h1 class="mt-8">{{ 'apps.title' | translate }}</h1>
        <p class="lead">{{ 'apps.subtitle' | translate }}</p>
      </div>
    </header>
    <section class="section section--tight">
      <div class="container grid grid-3">
        @for (app of apps; track app.id) {
          <article class="card apps-card">
            <div class="between wrap">
              <h2 class="h4"><a [routerLink]="['/apps', app.id]">{{ app.name }}</a></h2>
              <span [class]="'badge app-badge badge--' + (app.evidenceStatus || 'partial')">{{
                statusLabel(app.evidenceStatus || 'partial')
              }}</span>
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
            <div class="row mt-16">
              <a class="link" [routerLink]="['/apps', app.id]">{{ 'apps.open_showcase' | translate }} →</a>
              @if (app.repo) {
                <a class="link" [href]="app.repo" target="_blank" rel="noopener noreferrer">{{ 'apps.view_code' | translate }}</a>
              }
            </div>
          </article>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .apps-card {
        display: flex;
        flex-direction: column;
      }
      .apps-card h2 a:hover {
        color: var(--accent);
      }
      .app-badge {
        white-space: nowrap;
      }
    `,
  ],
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

  /**
   * @description The localized label of an evidence/status token.
   * @param {string} status - The `real`/`partial`/`illustrative`/`gap` token.
   * @returns {string} The localized label.
   */
  statusLabel(status: string): string {
    const label = this.site?.labels?.status?.[status as 'real' | 'partial' | 'illustrative' | 'gap'];
    return this.content.locale(label) || status;
  }
}
