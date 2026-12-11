import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { MarkdownPipe } from '../components/markdown.pipe';
import { CodeBlockComponent } from '../components/code-block/code-block.component';
import {
  ContentService,
  LocalizedValue,
  ModuleApiData,
  ModuleApiExport,
  ModuleDoc,
  PluginsData,
  SiteConfig,
} from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/ModuleDetailPageComponent
 * @description Dedicated rev-5 module detail page (`/modules/:name`).
 * @summary Renders one module's header, install command, markdown description and
 * tutorials, then its grounded main-API and per-export sections (each with a
 * real, syntax-highlighted example), an optional plugin parcel and related
 * modules from the same category. An unknown module name renders the 404 state.
 * Data comes from `assets/data/modules.json`, `module-apis.json` and
 * `plugins.json` through {@link ContentService}.
 */

/**
 * @description Angular component rendering one module detail page.
 * @summary Resolves the module from the route `:name` against the roster loaded
 * through {@link ContentService}, then joins its grounded API presentation data,
 * plugin parcel and related modules. The document title is set via
 * {@link SeoService} once the module resolves.
 * @class
 * @example
 * <app-module-detail-page></app-module-detail-page>
 */
@Component({
  selector: 'app-module-detail-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe, MarkdownPipe, CodeBlockComponent],
  template: `
    @if (mod) {
      <header class="page-head">
        <div class="container">
          <a class="link" routerLink="/modules">← {{ 'nav.modules' | translate }}</a>
          <div class="between wrap mt-16">
            <div>
              <h1 class="mt-8">{{ text(mod.title) || mod.name }}</h1>
              <p class="mono faint mt-8">{{ mod.package }}</p>
            </div>
            <span class="badge" [class.badge--ai]="isAi" [class.badge--free]="!isAi">{{
              isAi ? text(site?.labels?.commercial) : 'MPL-2.0'
            }}</span>
          </div>
          <p class="lead">{{ text(mod.summary) }}</p>
          <div class="row mt-24">
            @if (mod.name === 'integrations') {
              <a class="btn btn--sm" routerLink="/integrations">{{ 'modules.view_integrations' | translate }} →</a>
            }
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
            <span class="chip">{{ text(site?.labels?.version) }} {{ mod.version || '—' }}</span>
            <span class="chip">{{ text(site?.labels?.license) }} {{ mod.license || 'MPL-2.0' }}</span>
          </div>
        </div>
      </header>

      <section class="section section--tight">
        <div class="container grid grid-2" style="align-items:start">
          <article class="prose">
            <h2>{{ 'modules.read_more' | translate }}</h2>
            <div class="muted" [innerHTML]="text(mod.description) | markdown"></div>

            @if (mod.tutorials?.length) {
              <h2>{{ text(site?.labels?.tutorials) }}</h2>
              <ul>
                @for (tutorial of mod.tutorials; track $index) {
                  <li>
                    <strong>{{ text(tutorial.title) }}</strong>
                    @if (tutorial.summary) {
                      — {{ text(tutorial.summary) }}
                    }
                  </li>
                }
              </ul>
            }
          </article>

          <aside class="stack">
            <div class="code-block">
              <div class="code-block__head"><span>{{ text(site?.labels?.install) }}</span><span>bash</span></div>
              <pre tabindex="0"><code>npm install {{ mod.package }}</code></pre>
            </div>
            <div class="card">
              <span class="eyebrow">{{ text(site?.labels?.package) }}</span>
              <p class="mono mt-8">{{ mod.package }}</p>
              <div class="module-detail__links">
                @if (mod.links.repo) {
                  <a class="link" [href]="mod.links.repo" target="_blank" rel="noopener noreferrer">{{
                    'modules.view_repo' | translate
                  }}</a>
                }
                @if (mod.links.docs) {
                  <a class="link" [href]="mod.links.docs" target="_blank" rel="noopener noreferrer">{{
                    'modules.view_docs' | translate
                  }}</a>
                }
              </div>
            </div>
          </aside>
        </div>
      </section>

      @if (api?.mainApis?.length) {
        <section class="section section--subtle api-section" id="main-apis">
          <div class="container">
            <span class="eyebrow">{{ 'modules.detail_main_apis' | translate }}</span>
            <h2 class="h2 mt-8">{{ 'modules.detail_main_apis' | translate }}</h2>
            <p class="lead api-intro mt-16">{{ 'modules.detail_main_apis_lead' | translate }}</p>

            @for (apiItem of (api?.mainApis || []); track $index) {
              <article class="api-item">
                <div class="api-item__head">
                  <h3 class="api-item__name">{{ text(apiItem.name) }}</h3>
                  <span class="api-source">{{ apiItem.source }}</span>
                </div>
                <div class="api-item__grid">
                  <div>
                    <p class="api-item__desc">{{ text(apiItem.description) }}</p>
                    @if (apiItem.whatThisDoes) {
                      <div class="what-does">
                        <span class="what-does__label">{{ 'modules.detail_what_does' | translate }}</span>
                        <p>{{ text(apiItem.whatThisDoes) }}</p>
                      </div>
                    }
                  </div>
                  @if (apiItem.example) {
                    <app-code-block
                      [code]="apiItem.example"
                      [lang]="apiItem.lang || 'ts'"
                      [title]="text(apiItem.name)"
                      [ariaLabel]="text(apiItem.name)"
                    ></app-code-block>
                  }
                </div>
              </article>
            }
          </div>
        </section>
      }

      @if (api?.exports?.length) {
        <section class="section api-section" id="exports">
          <div class="container">
            <span class="eyebrow">{{ 'modules.detail_exports' | translate }}</span>
            <h2 class="h2 mt-8">{{ 'modules.detail_exports' | translate }}</h2>
            <p class="lead api-intro mt-16">{{ 'modules.detail_exports_lead' | translate }}</p>

            @if ((api?.exports?.length || 0) > 1) {
              <nav class="export-index" [attr.aria-label]="'modules.detail_jump' | translate">
                @for (exp of (api?.exports || []); track exp.subpath) {
                  <a class="chip" [href]="'#' + exportId(exp)">{{ exp.name }}</a>
                }
              </nav>
            }

            @for (exp of (api?.exports || []); track exp.subpath) {
              <article class="api-item" [id]="exportId(exp)">
                <div class="api-item__head">
                  <div>
                    <h3 class="api-item__name">{{ exp.name }}</h3>
                    <p class="api-item__path mt-8">{{ exp.importPath }}</p>
                  </div>
                  <span class="api-source">{{ exp.source }}</span>
                </div>
                <div class="api-item__grid">
                  <div>
                    <p class="api-item__desc">{{ text(exp.description) }}</p>
                    @if (exp.whatThisDoes) {
                      <div class="what-does">
                        <span class="what-does__label">{{ 'modules.detail_what_does' | translate }}</span>
                        <p>{{ text(exp.whatThisDoes) }}</p>
                      </div>
                    }
                  </div>
                  @if (exp.example) {
                    <app-code-block
                      [code]="exp.example"
                      [lang]="exp.lang || 'ts'"
                      [title]="exp.name"
                      [ariaLabel]="exp.name"
                    ></app-code-block>
                  } @else {
                    <p class="api-empty">{{ 'modules.detail_no_apis' | translate }}</p>
                  }
                </div>
              </article>
            }
          </div>
        </section>
      } @else if (mod) {
        <section class="section section--tight">
          <div class="container">
            <p class="muted">{{ 'modules.detail_no_apis' | translate }}</p>
          </div>
        </section>
      }

      @if (isPluginModule) {
        <section class="section section--subtle">
          <div class="container">
            <span class="eyebrow">{{ 'nav.plugins' | translate }}</span>
            <h2 class="h2 mt-8">{{ text(site?.labels?.pluginsSection) }}</h2>
            <div class="grid grid-2 mt-32">
              @for (pkg of plugins.packages; track pkg.id) {
                <article class="card">
                  <span class="mono faint">{{ pkg.name }} · v{{ pkg.version }}</span>
                  <h3 class="mt-8">{{ text(pkg.role) }}</h3>
                  <p class="muted mt-8">{{ text(pkg.summary) }}</p>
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
            <h2 class="h2">{{ text(site?.labels?.related) }}</h2>
            <div class="grid grid-3 mt-32">
              @for (rel of related; track rel.name) {
                <article class="module-card">
                  <h3><a [routerLink]="['/modules', rel.name]">{{ text(rel.title) }}</a></h3>
                  <span class="module-card__pkg">{{ rel.package }}</span>
                  <p class="module-card__summary">{{ text(rel.summary) }}</p>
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
  /** @description The shared content gateway. */
  readonly content = inject(ContentService);
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);

  /** @description The module being shown, once the route and roster resolve. */
  mod?: ModuleDoc;
  /** @description Up to three modules in the same category, for the related grid. */
  related: ModuleDoc[] = [];
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;
  /** @description The plugin registry, used for the plugin parcel. */
  plugins: PluginsData = { packages: [] } as unknown as PluginsData;
  /** @description The grounded API presentation data of the module, when present. */
  api?: ModuleApiData;
  private modules: ModuleDoc[] = [];
  private apis: Record<string, ModuleApiData> = {};
  private name = '';

  /**
   * @description Subscribes to the site, plugins, module-API and roster streams
   * and resolves the module for the active route name.
   * @returns {void}
   */
  ngOnInit(): void {
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.content.plugins.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((plugins) => (this.plugins = plugins));
    this.content.moduleApis.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((apis) => {
      this.apis = apis || {};
      this.resolve();
    });
    this.content.modules.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((modules) => {
      this.modules = modules;
      this.resolve();
    });
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.name = params.get('name') || '';
      this.resolve();
    });
  }

  /** @description Whether the module is the commercial `with-ai` module. */
  get isAi(): boolean {
    return this.mod?.name === 'with-ai';
  }

  /** @description Whether the module has a plugin parcel to render. */
  get isPluginModule(): boolean {
    return this.mod?.name === 'ui-decorators' || this.mod?.name === 'integrations';
  }

  /**
   * @description Resolves a localized value to its display string.
   * @param {LocalizedValue} value - The authored value.
   * @returns {string} The resolved string.
   */
  text(value: LocalizedValue): string {
    return this.content.locale(value);
  }

  /**
   * @description Builds the stable in-page anchor of an export subsection.
   * @param {ModuleApiExport} exp - The export subsection.
   * @returns {string} The `export-<slug>` anchor id.
   */
  exportId(exp: ModuleApiExport): string {
    return `export-${(exp.subpath || exp.name).replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`;
  }

  /**
   * @description Resolves the route module against the roster, joins its API data
   * and related modules, and updates the document title.
   * @returns {void}
   */
  private resolve(): void {
    if (!this.name || !this.modules.length) return;
    this.mod = this.modules.find((mod) => mod.name === this.name);
    if (!this.mod) return;
    this.api = this.apis[this.mod.name];
    this.seo.set('document.module', { module: this.content.locale(this.mod.title) || this.mod.name });
    this.related = this.modules
      .filter((mod) => mod.name !== this.mod!.name && mod.category === this.mod!.category)
      .slice(0, 3);
  }
}
