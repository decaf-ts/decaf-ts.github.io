import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { ContentService, NewsItem, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/NewsPageComponent
 * @description "News" page: the latest GitHub releases collected from the roster
 * repositories at build time.
 */

/**
 * @description Angular component rendering the release news list.
 * @summary Loads the collected news through {@link ContentService}, filters out
 * items whose repository is excluded in the site config, keeps the 30 most recent,
 * and renders each with its date, excerpt and links. The document title is set via
 * {@link SeoService}; an empty feed degrades to the translated empty state.
 * @class
 * @example
 * <app-news-page></app-news-page>
 */
@Component({
  selector: 'app-news-page',
  standalone: true,
  imports: [TranslatePipe, DatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'news.title' | translate }}</span>
        <h1 class="mt-8">{{ 'news.title' | translate }}</h1>
        <p class="lead">{{ 'news.subtitle' | translate }}</p>
      </div>
    </header>
    <section class="section section--tight">
      <div class="container">
        @if (items.length) {
          <div class="row-list">
            @for (item of items; track item.id) {
              <article class="row-item">
                <div>
                  <span class="mono faint">{{ item.repo || item.tag }}</span>
                  <div class="faint mt-8">{{ item.date | date: 'mediumDate' }}</div>
                </div>
                <div>
                  <h3><a [href]="item.url" target="_blank" rel="noopener noreferrer">{{ item.title }}</a></h3>
                  @if (item.excerpt) {
                    <p>{{ item.excerpt }}</p>
                  }
                </div>
                <a class="link" [href]="item.url" target="_blank" rel="noopener noreferrer">{{ 'news.view_release' | translate }}</a>
              </article>
            }
          </div>
        } @else {
          <p class="muted">{{ 'news.empty' | translate }}</p>
        }
      </div>
    </section>
  `,
})
export class NewsPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  /** @description The resolved site configuration, used for exclusion lists. */
  site?: SiteConfig;
  /** @description The filtered, date-ordered release items. */
  items: NewsItem[] = [];

  /**
   * @description Sets the page title and subscribes to the site and news streams.
   * @summary News is filtered against the site exclusion lists and capped at 30
   * items.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('news.document_title');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.content.news.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((items) => {
      const excluded = new Set([
        ...(this.site?.exclusions || []),
        ...(this.site?.rosterExclusions || []),
      ]);
      this.items = items.filter((item) => !excluded.has(item.repo || '')).slice(0, 30);
    });
  }
}
