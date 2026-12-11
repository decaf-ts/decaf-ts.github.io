import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ContentService, LocalizedValue, ModuleDoc, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/ModulesPageComponent
 * @description "Modules" page: the searchable, category-filterable module roster.
 */

/**
 * @description Angular component rendering the module catalogue.
 * @summary Loads the site config and module roster through {@link ContentService};
 * the category chips come from `site.categories`, and the visible grid is derived
 * from the free-text query and the selected category by the {@link filtered}
 * getter. The document title is set via {@link SeoService}.
 * @class
 * @example
 * <app-modules-page></app-modules-page>
 */
@Component({
  selector: 'app-modules-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'modules.kicker' | translate }}</span>
        <h1 class="mt-8">{{ 'modules.title' | translate }}</h1>
        <p class="lead">{{ 'modules.subtitle' | translate }}</p>
        <p class="module-count mt-16">
          {{ content.locale(site?.moduleCountNote) }} · {{ content.locale(site?.packageCountNote) }}
        </p>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container">
        <div class="module-toolbar">
          <label class="sr-only" for="module-search">{{ 'modules.search' | translate }}</label>
          <input
            id="module-search"
            class="module-search"
            type="search"
            [placeholder]="content.locale(site?.searchPlaceholder)"
            [value]="query"
            (input)="setQuery($any($event.target).value)"
          />
          <div class="module-filters" role="group" [attr.aria-label]="'modules.all' | translate">
            @for (cat of categories; track cat.id) {
              <button
                type="button"
                class="chip"
                [class.chip--active]="category === cat.id"
                [attr.aria-pressed]="category === cat.id"
                (click)="category = cat.id"
              >
                {{ content.locale(cat.label) }}
              </button>
            }
          </div>
          <span class="module-count">{{ filtered.length }} / {{ modules.length }}</span>
        </div>

        <div class="module-grid">
          @for (mod of filtered; track mod.name) {
            <article class="module-card">
              <div class="module-card__top">
                <h3><a [routerLink]="moduleLink(mod)">{{ content.locale(mod.title) }}</a></h3>
                <span class="badge" [class.badge--ai]="isAi(mod)" [class.badge--free]="!isAi(mod)">{{
                  isAi(mod) ? content.locale(site?.labels?.commercial) : 'MPL-2.0'
                }}</span>
              </div>
              <span class="module-card__pkg">{{ mod.package }}</span>
              <p class="module-card__summary">{{ content.locale(mod.summary) }}</p>
              <div class="module-card__links">
                @if (mod.name === 'integrations') {
                  <a class="link" [routerLink]="['/integrations']">{{ 'modules.view_integrations' | translate }} →</a>
                }
                @if (mod.links.repo) {
                  <a class="link" [href]="mod.links.repo" target="_blank" rel="noopener noreferrer">{{ 'modules.view_repo' | translate }}</a>
                }
                @if (mod.links.docs) {
                  <a class="link" [href]="mod.links.docs" target="_blank" rel="noopener noreferrer">{{ 'modules.view_docs' | translate }}</a>
                }
              </div>
            </article>
          }
        </div>
        @if (!filtered.length) {
          <p class="muted mt-32">{{ content.locale(site?.labels?.emptyModules) }}</p>
        }
      </div>
    </section>
  `,
})
export class ModulesPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);

  /** @description The full module roster. */
  modules: ModuleDoc[] = [];
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;
  /** @description The category filter chips from the site config. */
  categories: { id: string; label: LocalizedValue }[] = [];
  /** @description The active category id, or `'all'` for no category filter. */
  category = 'all';
  /** @description The current free-text search query. */
  query = '';

  /**
   * @description Sets the page title and subscribes to the site and modules
   * streams.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('document.modules');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => {
      this.site = site;
      this.categories = site.categories;
    });
    this.content.modules.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((modules) => {
      this.modules = modules;
    });
  }

  /**
   * @description The modules visible under the active category and query.
   * @summary Case-insensitive match against the name, package, localized title and
   * localized summary; the category filter is applied first.
   * @returns {ModuleDoc[]} The filtered modules.
   */
  get filtered(): ModuleDoc[] {
    const q = this.query.trim().toLowerCase();
    return this.modules.filter((mod) => {
      const inCategory = this.category === 'all' || mod.category === this.category;
      if (!inCategory) return false;
      if (!q) return true;
      return [mod.name, mod.package, this.content.locale(mod.title), this.content.locale(mod.summary)]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }

  /**
   * @description Updates the active search query.
   * @param {string} value - The new query string.
   * @returns {void}
   */
  setQuery(value: string): void {
    this.query = value;
  }

  /**
   * @description The route of a module card: the dedicated integrations
   * catalogue for the `integrations` module, otherwise the module detail page.
   * @param {ModuleDoc} mod - The module to link.
   * @returns {string[]} The router link segments.
   */
  moduleLink(mod: ModuleDoc): string[] {
    return mod.name === 'integrations' ? ['/integrations'] : ['/modules', mod.name];
  }

  /**
   * @description Whether a module is the commercial `with-ai` module.
   * @param {ModuleDoc} mod - The module to classify.
   * @returns {boolean} `true` when the module is `with-ai`.
   */
  isAi(mod: ModuleDoc): boolean {
    return mod.name === 'with-ai';
  }
}
