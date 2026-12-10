import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ContentService, ModuleDoc, PluginsData, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/DocsPageComponent
 * @description "Documentation" page: the module documentation index plus the
 * plugin packages that extend the framework.
 */

/**
 * @description Angular component rendering the documentation index.
 * @summary Loads the module roster, the site config and the plugin registry through
 * {@link ContentService}, then renders one card per module (version, package,
 * localized summary, docs/repo links) and a plugin section. The document title is
 * set via {@link SeoService}.
 * @class
 * @example
 * <app-docs-page></app-docs-page>
 */
@Component({
  selector: 'app-docs-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'documentation.kicker' | translate }}</span>
        <h1 class="mt-8">{{ 'documentation.title' | translate }}</h1>
        <p class="lead">{{ 'documentation.subtitle' | translate }}</p>
        <p class="module-count mt-16">{{ content.locale(site?.labels?.generatedFromSource) }} · {{ content.locale(site?.moduleCountNote) }} · {{ content.locale(site?.packageCountNote) }}</p>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container">
        <div class="module-grid">
          @for (mod of modules; track mod.name) {
            <article class="module-card">
              <div class="module-card__top">
                <h3>{{ content.locale(mod.title) }}</h3>
                <span class="mono faint">v{{ mod.version || '—' }}</span>
              </div>
              <span class="module-card__pkg">{{ mod.package }}</span>
              <p class="module-card__summary">{{ content.locale(mod.summary) }}</p>
              <div class="module-card__links">
                @if (mod.links.docs) {
                  <a class="link" [href]="mod.links.docs" target="_blank" rel="noopener noreferrer">{{ 'documentation.open_docs' | translate }}</a>
                }
                @if (mod.links.repo) {
                  <a class="link" [href]="mod.links.repo" target="_blank" rel="noopener noreferrer">{{ 'documentation.repo' | translate }}</a>
                }
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container">
        <span class="eyebrow">{{ 'nav.plugins' | translate }}</span>
        <h2 class="h2 mt-8">{{ content.locale(site?.labels?.pluginsSection) }}</h2>
        <div class="grid grid-3 mt-32">
          @for (pkg of plugins.packages; track pkg.id) {
            <article class="card">
              <span class="mono faint">{{ pkg.name }}</span>
              <h3 class="mt-8">{{ content.locale(pkg.role) }}</h3>
              <p class="muted mt-8">{{ content.locale(pkg.summary) }}</p>
              <div class="module-card__links mt-16">
                <a class="link" [href]="pkg.docs" target="_blank" rel="noopener noreferrer">{{ 'documentation.open_docs' | translate }}</a>
                <a class="link" routerLink="/plugins">{{ 'cta.read_more' | translate }}</a>
              </div>
            </article>
          }
        </div>
      </div>
    </section>
  `,
})
export class DocsPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  /** @description The module roster rendered as documentation cards. */
  modules: ModuleDoc[] = [];
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;
  /** @description The plugin registry; defaults to an empty package list. */
  plugins: PluginsData = { packages: [] } as unknown as PluginsData;

  /**
   * @description Sets the page title and subscribes to the site, modules and
   * plugins streams.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('documentation.document_title');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.content.modules.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((modules) => (this.modules = modules));
    this.content.plugins.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((plugins) => (this.plugins = plugins));
  }
}
