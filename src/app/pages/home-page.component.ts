import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ContentService, CaptureEntry, CaptureManifest, ModuleDoc, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/HomePageComponent
 * @description Landing page of the rev-4 decaf-ts site: the hero, the supported
 * platforms strip, the value pillars, the featured modules, the showcase teaser,
 * the free-vs-commercial split and the FAQ.
 */

/**
 * @description Angular component rendering the site homepage.
 * @summary Reads the site config, supported platforms, module roster and capture
 * manifest from {@link ContentService}, then projects the featured modules and the
 * two hero/showcase captures. All marketing copy is translated through
 * `ngx-translate`; missing/partial data degrades to an empty section rather than
 * an error. The title is set through {@link SeoService}.
 * @class
 * @example
 * <app-home-page></app-home-page>
 */
@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <section class="hero">
      <div class="container hero__grid">
        <div>
          <span class="eyebrow hero__eyebrow">{{ 'hero.eyebrow' | translate }}</span>
          <h1>{{ 'hero.title' | translate }}</h1>
          <p class="lead">{{ 'hero.subtitle' | translate }}</p>
          <div class="hero__actions">
            <a class="btn" routerLink="/documentation">{{ 'hero.primary_cta' | translate }}</a>
            <a class="btn btn--secondary" routerLink="/modules">{{ 'hero.secondary_cta' | translate }}</a>
          </div>
          <p class="hero__proof">{{ 'hero.proof' | translate }}</p>
        </div>
        @if (heroCapture) {
          <figure class="hero__visual">
            <img
              [src]="content.capturePath(heroCapture.file)"
              [alt]="heroCapture.screen"
              width="1440"
              height="900"
            />
            <figcaption class="hero__caption">
              <span>{{ content.caption(heroCapture.file, site) }}</span>
              <span class="status" [class]="'status status--' + heroCapture.status">{{
                content.locale(site?.labels?.status?.[heroCapture.status])
              }}</span>
            </figcaption>
          </figure>
        }
      </div>
    </section>

    <section class="section section--tight">
      <div class="container">
        <div class="between wrap">
          <span class="eyebrow">{{ content.locale(supportsTitle) }}</span>
        </div>
        <div class="supports mt-24">
          @for (item of supports; track item.name) {
            <span class="supports__item">
              <img [src]="item.icon" alt="" aria-hidden="true" />
              {{ item.name }}
            </span>
          }
        </div>
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container">
        <span class="eyebrow">{{ 'value.kicker' | translate }}</span>
        <h2 class="h2 mt-8">{{ 'value.title' | translate }}</h2>
        <p class="lead mt-16">{{ 'value.description' | translate }}</p>
        <div class="grid grid-3 mt-40">
          @for (pillar of valuePillars(); track pillar.key) {
            <article class="card card--flat">
              <h3>{{ pillar.title }}</h3>
              <p class="muted mt-8">{{ pillar.description }}</p>
            </article>
          }
        </div>
        <div class="divider mt-40"></div>
        <div class="grid grid-2 mt-32">
          <div>
            <h3 class="h3">{{ 'value.portability_title' | translate }}</h3>
            <p class="muted mt-8">{{ 'value.portability_description' | translate }}</p>
          </div>
          <div class="code-block">
            <div class="code-block__head"><span>models/product.ts</span><span>TypeScript</span></div>
            <pre tabindex="0"><code>{{ site?.snippets?.oneModel }}</code></pre>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="between wrap">
          <div>
            <span class="eyebrow">{{ 'modules.kicker' | translate }}</span>
            <h2 class="h2 mt-8">{{ 'modules.title' | translate }}</h2>
          </div>
          <a class="link" routerLink="/modules">{{ 'cta.explore_modules' | translate }} <span class="arrow">→</span></a>
        </div>
        <div class="module-grid mt-32">
          @for (mod of featured; track mod.name) {
            <article class="module-card">
              <div class="module-card__top">
                <h3><a [routerLink]="['/modules', mod.name]">{{ content.locale(mod.title) }}</a></h3>
                <span class="badge" [class.badge--ai]="mod.name === 'with-ai'" [class.badge--free]="mod.name !== 'with-ai'">{{
                  mod.name === 'with-ai' ? 'Commercial' : 'MPL-2.0'
                }}</span>
              </div>
              <span class="module-card__pkg">{{ mod.package }}</span>
              <p class="module-card__summary">{{ content.locale(mod.summary) }}</p>
              <div class="module-card__links">
                <a class="link" [routerLink]="['/modules', mod.name]">{{ 'modules.read_more' | translate }}</a>
                @if (mod.links.repo) {
                  <a class="link" [href]="mod.links.repo" target="_blank" rel="noopener noreferrer">{{ 'modules.view_repo' | translate }}</a>
                }
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container grid grid-2" style="align-items:center">
        <div>
          <span class="eyebrow">{{ 'showcase.kicker' | translate }}</span>
          <h2 class="h2 mt-8">{{ 'showcase.title' | translate }}</h2>
          <p class="lead mt-16">{{ 'showcase.subtitle' | translate }}</p>
          <div class="row mt-32">
            <a class="btn btn--secondary" routerLink="/showcase">{{ 'showcase.see_how' | translate }}</a>
            <a class="link" routerLink="/user-stories">User stories <span class="arrow">→</span></a>
          </div>
        </div>
        @if (teaserCapture) {
          <figure class="capture">
            <img [src]="content.capturePath(teaserCapture.file)" [alt]="teaserCapture.screen" width="1440" height="900" />
            <figcaption class="capture__caption">
              <span>{{ content.caption(teaserCapture.file, site) }}</span>
              <span class="status" [class]="'status status--' + teaserCapture.status">{{ content.locale(site?.labels?.status?.[teaserCapture.status]) }}</span>
            </figcaption>
          </figure>
        }
      </div>
    </section>

    <section class="section">
      <div class="container">
        <span class="eyebrow">{{ 'free_paid.kicker' | translate }}</span>
        <h2 class="h2 mt-8">{{ 'free_paid.title' | translate }}</h2>
        <p class="lead mt-16">{{ 'free_paid.description' | translate }}</p>
        <div class="grid grid-2 mt-32">
          <article class="card">
            <span class="badge badge--free">{{ 'free_paid.free_label' | translate }}</span>
            <h3 class="h3 mt-16">{{ 'free_paid.free_title' | translate }}</h3>
            <p class="muted mt-8">{{ 'free_paid.free_description' | translate }}</p>
            <a class="link mt-16" routerLink="/license">{{ 'cta.view_license' | translate }} <span class="arrow">→</span></a>
          </article>
          <article class="card">
            <span class="badge badge--ai">{{ 'free_paid.ai_label' | translate }}</span>
            <h3 class="h3 mt-16">{{ 'free_paid.ai_title' | translate }}</h3>
            <p class="muted mt-8">{{ 'free_paid.ai_description' | translate }}</p>
            <a class="link mt-16" routerLink="/enterprise#contact">{{ 'free_paid.cta_ai' | translate }} <span class="arrow">→</span></a>
          </article>
        </div>
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container grid grid-2">
        <div>
          <span class="eyebrow">{{ 'faq.kicker' | translate }}</span>
          <h2 class="h2 mt-8">{{ 'faq.title' | translate }}</h2>
          <p class="lead mt-16">{{ 'faq.description' | translate }}</p>
        </div>
        <div class="faq">
          @for (item of faqItems(); track item.q) {
            <details>
              <summary>{{ item.q }}</summary>
              <p>{{ item.a }}</p>
            </details>
          }
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container center">
        <h2 class="h2">{{ 'hero.title' | translate }}</h2>
        <div class="row mt-24" style="justify-content:center">
          <a class="btn" routerLink="/documentation">{{ 'cta.start_building' | translate }}</a>
          <a class="btn btn--secondary" routerLink="/modules">{{ 'cta.explore_modules' | translate }}</a>
        </div>
      </div>
    </section>
  `,
})
export class HomePageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly translate = inject(TranslateService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);

  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;
  /** @description The full module roster used to resolve the featured subset. */
  modules: ModuleDoc[] = [];
  /** @description The featured modules resolved from `site.featuredModules`. */
  featured: ModuleDoc[] = [];
  /** @description Supported platforms rendered in the strip. */
  supports: { name: string; icon: string }[] = [];
  /** @description Localized title of the supported-platforms strip. */
  supportsTitle: any = '';
  /** @description The full capture manifest, once loaded. */
  manifest?: CaptureManifest;
  /** @description The hero capture (`01-chat-rich.png`) if present. */
  heroCapture?: CaptureEntry;
  /** @description The showcase teaser capture (`13-workflow-canvas.png`) if present. */
  teaserCapture?: CaptureEntry;

  /**
   * @description Sets the page title and subscribes to the content streams.
   * @summary Subscriptions are torn down with `takeUntilDestroyed`. Featured
   * modules fall back to `core`, `for-angular` and `for-nest` when the site does
   * not specify `featuredModules`; captures are selected by file name.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('document.home');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => {
      this.site = site;
    });
    this.content.supports.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => {
      this.supports = data.items;
      this.supportsTitle = data.title;
    });
    this.content.modules.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((modules) => {
      this.modules = modules;
      const names = this.site?.featuredModules || ['core', 'for-angular', 'for-nest'];
      this.featured = names
        .map((name) => modules.find((mod) => mod.name === name))
        .filter((mod): mod is ModuleDoc => !!mod);
    });
    this.content.captures.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((manifest) => {
      this.manifest = manifest;
      this.heroCapture = manifest.entries.find((entry) => entry.file === '01-chat-rich.png');
      this.teaserCapture = manifest.entries.find((entry) => entry.file === '13-workflow-canvas.png');
    });
  }

  /**
   * @description Reads the translated value pillars.
   * @returns {Object[]} The pillars (`key`, `title`, `description`), or an empty
   * array when the translation is not an array.
   */
  valuePillars(): { key: string; title: string; description: string }[] {
    const pillars = this.translate.instant('value.pillars');
    return Array.isArray(pillars) ? pillars : [];
  }

  /**
   * @description Reads the translated FAQ items.
   * @returns {Object[]} The question/answer pairs (`q`, `a`), or an empty array
   * when the translation is not an array.
   */
  faqItems(): { q: string; a: string }[] {
    const items = this.translate.instant('faq.items');
    return Array.isArray(items) ? items : [];
  }

}
