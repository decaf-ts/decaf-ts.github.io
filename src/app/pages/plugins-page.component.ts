import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { ContentService, PluginsData, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/PluginsPageComponent
 * @description "Plugins" page: the plugin packages, contribution kinds, decorator
 * vocabulary, capabilities and tabbed examples.
 */

/**
 * @description Angular component rendering the plugin ecosystem.
 * @summary Loads the site config and the `plugins.json` registry through
 * {@link ContentService}, pre-serializes the manifest for the code panel, and
 * tracks the active example tab. The document title is set via
 * {@link SeoService}.
 * @class
 * @example
 * <app-plugins-page></app-plugins-page>
 */
@Component({
  selector: 'app-plugins-page',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'nav.plugins' | translate }}</span>
        <h1 class="mt-8">{{ content.locale(site?.uiText?.pluginsTitle) }}</h1>
        <p class="lead">
{{ content.locale(site?.uiText?.pluginsSubtitle) }}
        </p>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container">
        <div class="grid grid-3">
          @for (pkg of data?.packages; track pkg.id) {
            <article class="card">
              <div class="between wrap">
                <span class="mono faint">{{ pkg.name }}</span>
                <span class="badge">API v{{ pkg.apiVersion }}</span>
              </div>
              <h3 class="h4 mt-16">{{ content.locale(pkg.role) }}</h3>
              <p class="muted mt-8">{{ content.locale(pkg.summary) }}</p>
              <div class="row mt-16">
                <span class="chip">v{{ pkg.version }}</span>
                <span class="chip">{{ pkg.licence }}</span>
              </div>
              <div class="module-card__links mt-16">
                <a class="link" [href]="pkg.docs" target="_blank" rel="noopener noreferrer">{{ 'documentation.open_docs' | translate }}</a>
                <a class="link" [href]="pkg.repo" target="_blank" rel="noopener noreferrer">{{ 'modules.view_repo' | translate }}</a>
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container">
        <h2 class="h2">{{ content.locale(site?.uiText?.contributionKinds) }}</h2>
        <div class="grid grid-3 mt-32">
          @for (kind of data?.contributionKinds; track kind.id) {
            <article class="card">
              <h3 class="h4">{{ content.locale(kind.label) }}</h3>
              <p class="muted mt-8">{{ content.locale(kind.description) }}</p>
              <span class="mono faint">{{ '@' + kind.id }}</span>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container grid grid-2" style="align-items:start">
        <div>
          <h2 class="h2">{{ content.locale(site?.uiText?.decoratorsTitle) }}</h2>
          <p class="muted mt-16">
{{ content.locale(site?.uiText?.decoratorsBody) }}
          </p>
          <div class="row mt-24">
            @for (decorator of data?.decorators; track decorator) {
              <span class="chip mono">{{ decorator }}</span>
            }
          </div>
          <h3 class="h4 mt-32">{{ content.locale(site?.uiText?.capabilities) }}</h3>
          <div class="row mt-16">
            @for (capability of data?.capabilities; track capability) {
              <span class="chip">{{ capability }}</span>
            }
          </div>
        </div>
        <div class="code-block">
          <div class="code-block__head"><span>package.json</span><span>manifest</span></div>
          <pre tabindex="0"><code>{{ manifestCode }}</code></pre>
        </div>
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container">
        <h2 class="h2">{{ content.locale(site?.uiText?.examplesTitle) }}</h2>
        <div class="code-tabs mt-24">
          @for (example of data?.examples; track example.id; let i = $index) {
            <button type="button" [attr.aria-pressed]="active === i" (click)="active = i">
              {{ content.locale(example.title) }}
            </button>
          }
        </div>
        @if (data?.examples?.[active]; as example) {
          <div class="code-block">
            <div class="code-block__head"><span>{{ content.locale(example.title) }}</span><span>{{ example.lang }}</span></div>
            <pre tabindex="0"><code>{{ example.code }}</code></pre>
          </div>
        }
        <p class="module-count mt-24">{{ content.locale(data?.notes) }}</p>
      </div>
    </section>
  `,
})
export class PluginsPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  /** @description The plugin registry, once loaded. */
  data?: PluginsData;
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;
  /** @description The index of the active example tab. */
  active = 0;
  /** @description The pretty-printed plugin manifest shown in the code panel. */
  manifestCode = '';

  /**
   * @description Sets the page title and subscribes to the site and plugin
   * streams; the plugin manifest is serialized for display.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('meta.site_title');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.content.plugins.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => {
      this.data = data;
      this.manifestCode = JSON.stringify(data.manifest, null, 2);
    });
  }
}
