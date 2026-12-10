import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { MarkdownPipe } from '../components/markdown.pipe';
import { ContentService, ModuleDoc, PluginsData, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/ModuleDetailPageComponent
 * @description "Module detail" page: the per-module hero, overview, features,
 * tutorials, install command, examples, related modules and (for plugin modules)
 * the plugin section.
 */

/**
 * @description Angular component rendering a single module's detail page.
 * @summary Resolves the module named by the `:name` route parameter from the
 * roster and, once resolved, sets a module-specific document title and computes up
 * to three related modules of the same category. Unknown names render the inline
 * 404 state. All copy is localized through {@link ContentService}.
 * @class
 * @example
 * <app-module-detail-page></app-module-detail-page>
 */
@Component({
  selector: 'app-module-detail-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe, MarkdownPipe],
  template: `
    @if (mod) {
      <header class="page-head">
        <div class="container">
          <a class="link" routerLink="/modules">← {{ 'nav.modules' | translate }}</a>
          <div class="between wrap mt-16">
            <div>
              <h1 class="mt-8">{{ content.locale(mod.title) || mod.name }}</h1>
              <p class="mono faint mt-8">{{ mod.package }}</p>
            </div>
            <span class="badge" [class.badge--ai]="isAi" [class.badge--free]="!isAi">{{
              isAi ? content.locale(site?.labels?.commercial) : 'MPL-2.0'
            }}</span>
          </div>
          <p class="lead">{{ content.locale(mod.summary) }}</p>
          <div class="row mt-24">
            @if (mod.links.repo) {
              <a class="btn btn--secondary btn--sm" [href]="mod.links.repo" target="_blank" rel="noopener noreferrer">{{
                'modules.view_repo' | translate
              }}</a>
            }
            @if (mod.links.docs) {
              <a class="btn btn--secondary btn--sm" [href]="mod.links.docs" target="_blank" rel="noopener noreferrer">{{
                'modules.view_docs' | translate
              }}</a>
            }
            <span class="chip">{{ content.locale(site?.labels?.version) }} {{ mod.version || '—' }}</span>
            <span class="chip">{{ content.locale(site?.labels?.license) }} {{ mod.license || 'MPL-2.0' }}</span>
          </div>
        </div>
      </header>

      <section class="section section--tight">
        <div class="container grid grid-2" style="align-items:start">
          <article class="prose">
            <h2>{{ 'modules.read_more' | translate }}</h2>
            <div class="muted" [innerHTML]="content.locale(mod.description) | markdown"></div>

            @if (mod.features?.length) {
              <h2>{{ content.locale(site?.labels?.features) }}</h2>
              <ul>
                @for (feature of mod.features; track $index) {
                  <li>
                    <strong>{{ content.locale(feature.title) }}</strong> —
                    {{ content.locale(feature.description) }}
                  </li>
                }
              </ul>
            }

            @if (mod.tutorials?.length) {
              <h2>{{ content.locale(site?.labels?.tutorials) }}</h2>
              <ul>
                @for (tutorial of mod.tutorials; track $index) {
                  <li>
                    <strong>{{ content.locale(tutorial.title) }}</strong>
                    @if (tutorial.summary) {
                      — {{ content.locale(tutorial.summary) }}
                    }
                  </li>
                }
              </ul>
            }
          </article>

          <aside class="stack">
            <div class="code-block">
              <div class="code-block__head"><span>{{ content.locale(site?.labels?.install) }}</span><span>bash</span></div>
              <pre tabindex="0"><code>npm install {{ mod.package }}</code></pre>
            </div>
            @if (mod.examples?.length) {
              @for (example of mod.examples; track $index) {
                <div class="code-block">
                  <div class="code-block__head">
                    <span>{{ content.locale(example.title) }}</span>
                    <span>{{ example.lang || 'typescript' }}</span>
                  </div>
                  <pre tabindex="0"><code>{{ example.code }}</code></pre>
                </div>
              }
            }
          </aside>
        </div>
      </section>

      @if (isPluginModule) {
        <section class="section section--subtle">
          <div class="container">
            <span class="eyebrow">{{ 'nav.plugins' | translate }}</span>
            <h2 class="h2 mt-8">{{ content.locale(site?.labels?.pluginsSection) }}</h2>
            <div class="grid grid-2 mt-32">
              @for (pkg of plugins.packages; track pkg.id) {
                <article class="card">
                  <span class="mono faint">{{ pkg.name }} · v{{ pkg.version }}</span>
                  <h3 class="mt-8">{{ content.locale(pkg.role) }}</h3>
                  <p class="muted mt-8">{{ content.locale(pkg.summary) }}</p>
                  <a class="link mt-16" routerLink="/plugins">{{ 'cta.read_more' | translate }} <span class="arrow">→</span></a>
                </article>
              }
            </div>
          </div>
        </section>
      }

      @if (related.length) {
        <section class="section">
          <div class="container">
            <h2 class="h2">{{ content.locale(site?.labels?.related) }}</h2>
            <div class="grid grid-3 mt-32">
              @for (rel of related; track rel.name) {
                <article class="module-card">
                  <h3><a [routerLink]="['/modules', rel.name]">{{ content.locale(rel.title) }}</a></h3>
                  <span class="module-card__pkg">{{ rel.package }}</span>
                  <p class="module-card__summary">{{ content.locale(rel.summary) }}</p>
                </article>
              }
            </div>
          </div>
        </section>
      }
    } @else {
      <section class="section">
        <div class="container">
          <h1 class="h2">404</h1>
          <p class="muted mt-8">{{ 'not_found.description' | translate }}</p>
          <a class="btn mt-24" routerLink="/modules">{{ 'not_found.cta' | translate }}</a>
        </div>
      </section>
    }
  `,
})
export class ModuleDetailPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);

  /** @description The resolved module, or `undefined` for an unknown name. */
  mod?: ModuleDoc;
  /** @description Up to three modules of the same category. */
  related: ModuleDoc[] = [];
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;
  /** @description The plugin registry; defaults to an empty package list. */
  plugins: PluginsData = { packages: [] } as unknown as PluginsData;
  /** @description The full module roster used for resolution. */
  private modules: ModuleDoc[] = [];
  /** @description The current `:name` route parameter. */
  private name = '';

  /**
   * @description Subscribes to the site, plugins, modules and route-parameter
   * streams and resolves the module whenever either the roster or the name changes.
   * @returns {void}
   */
  ngOnInit(): void {
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.content.plugins.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((plugins) => (this.plugins = plugins));
    this.content.modules.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((modules) => {
      this.modules = modules;
      this.resolve();
    });
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.name = params.get('name') || '';
      this.resolve();
    });
  }

  /**
   * @description Whether the resolved module is the commercial `with-ai` module.
   * @returns {boolean} `true` when the current module is `with-ai`.
   */
  get isAi(): boolean {
    return this.mod?.name === 'with-ai';
  }

  /**
   * @description Whether the resolved module is a plugin host module.
   * @returns {boolean} `true` for `ui-decorators` and `integrations`.
   */
  get isPluginModule(): boolean {
    return this.mod?.name === 'ui-decorators' || this.mod?.name === 'integrations';
  }

  /**
   * @description Resolves the module from the roster and computes its related
   * modules.
   * @summary No-op until both the name and the roster are available. On a hit it
   * sets the module-specific title via {@link SeoService} and selects up to three
   * other modules that share the same category.
   * @returns {void}
   * @private
   */
  private resolve(): void {
    if (!this.name || !this.modules.length) return;
    this.mod = this.modules.find((mod) => mod.name === this.name);
    if (!this.mod) return;
    this.seo.set('document.module', { module: this.content.locale(this.mod.title) || this.mod.name });
    this.related = this.modules
      .filter((mod) => mod.name !== this.mod!.name && mod.category === this.mod!.category)
      .slice(0, 3);
  }
}
