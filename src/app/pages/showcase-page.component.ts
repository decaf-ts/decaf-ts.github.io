import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import {
  ContentService,
  DemoRegistry,
  ShowcaseHighlight,
  SiteConfig,
} from '../services/content.service';
import { SeoService } from '../services/seo.service';

const ALLOWED_DEMO_HOSTS = ['decaf-ts.github.io'];

function isAllowedDemoUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && ALLOWED_DEMO_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}

/**
 * @module app/pages/ShowcasePageComponent
 * @description "Showcase" page: the lazy-loaded live demo iframes (with static
 * fallbacks) and the highlighted code examples.
 */

/**
 * @description Angular component rendering the live demos and code highlights.
 * @summary Loads the demo registry and showcase highlights through
 * {@link ContentService}. Each demo iframe is loaded on demand, sanitized through
 * {@link DomSanitizer}, guarded by a 20-second fallback timer, and replaced by its
 * static image when it fails. Timers are cleared on destroy. The document title is
 * set via {@link SeoService}.
 * @class
 * @example
 * <app-showcase-page></app-showcase-page>
 */
@Component({
  selector: 'app-showcase-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'showcase.kicker' | translate }}</span>
        <h1 class="mt-8">{{ 'showcase.title' | translate }}</h1>
        <p class="lead">{{ 'showcase.subtitle' | translate }}</p>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container">
        <h2 class="h2">{{ content.locale(site?.uiText?.showcaseLive) }}</h2>
        <p class="muted mt-8">{{ content.locale(site?.uiText?.iframeNote) }}</p>
        <div class="grid grid-2 mt-32">
          @for (demo of demos?.iframes; track demo.id) {
            <div class="demo-shell">
              <div class="demo-shell__bar">
                <span>{{ content.locale(demo.title) }}</span>
                <span class="mono faint">{{ demo.renderer }}</span>
              </div>
              @if (loaded[demo.id] && safeSources[demo.id]; as safeUrl) {
                <iframe
                  [src]="safeUrl"
                  [title]="content.locale(demo.title)"
                  sandbox="allow-scripts allow-popups allow-forms"
                  referrerpolicy="no-referrer-when-downgrade"
                  loading="lazy"
                  [style.aspect-ratio]="demo.aspect"
                  (load)="onIframeLoaded(demo.id)"
                  (error)="onIframeFailed(demo.id)"
                ></iframe>
              } @else {
                <div class="demo-fallback">
                  <img [src]="demo.fallback" [alt]="content.locale(demo.title)" width="1440" height="900" />
                  <div class="row mt-16">
                    <button class="btn btn--sm" type="button" (click)="load(demo.id)">
                      {{ content.locale(site?.uiText?.loadDemo) }}
                    </button>
                    @if (openLinks[demo.id]; as openUrl) {
                      <a class="link" [href]="openUrl" target="_blank" rel="noopener noreferrer">{{
                        content.locale(site?.labels?.openDemo)
                      }}</a>
                    }
                  </div>
                  <p class="form__note mt-8">{{ content.locale(site?.labels?.staticPreview) }}</p>
                  @if (failed[demo.id]) {
                    <p class="form__note mt-8" role="status">{{ content.locale(site?.labels?.embedFailed) }}</p>
                  }
                </div>
              }
            </div>
          }
        </div>
        <div class="card mt-32">
          <div class="between wrap">
            <div>
              <h3 class="h4">{{ content.locale(site?.uiText?.reactSwap) }}</h3>
              <p class="muted mt-8">{{ content.locale(site?.uiText?.reactSwapBody) }}</p>
            </div>
            <span class="badge">{{ demos?.reactSwap?.status }}</span>
          </div>
          <div class="code-block mt-16">
            <div class="code-block__head"><span>renderer: "react"</span><span>{{ 'nav.showcase' | translate }}</span></div>
            <pre tabindex="0"><code>{{ reactContract }}</code></pre>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container">
        <h2 class="h2">{{ content.locale(site?.uiText?.showcaseCode) }}</h2>
        <div class="stack mt-32">
          @for (highlight of highlights; track highlight.id) {
            <article class="card">
              <div class="between wrap">
                <div>
                  <h3 class="h3">{{ content.locale(highlight.title) }}</h3>
                  <p class="muted mt-8">{{ content.locale(highlight.tagline) }}</p>
                </div>
                @if (modulesOf(highlight).length) {
                  <div class="row">
                    @for (mod of modulesOf(highlight); track mod) {
                      <span class="chip mono">{{ mod }}</span>
                    }
                  </div>
                }
              </div>
              @if (highlight.codeExamples?.length) {
                <div class="code-tabs mt-24">
                  @for (example of highlight.codeExamples; track $index; let i = $index) {
                    <button type="button" [attr.aria-pressed]="codeIndex[highlight.id || ''] === i" (click)="codeIndex[highlight.id || ''] = i">
                      {{ content.locale(example.title) }}
                    </button>
                  }
                </div>
                @if (highlight.codeExamples[codeIndex[highlight.id || ''] || 0]; as example) {
                  <div class="code-block">
                    <div class="code-block__head"><span>{{ content.locale(example.title) }}</span><span>{{ example.lang || 'typescript' }}</span></div>
                    <pre tabindex="0"><code>{{ example.code }}</code></pre>
                  </div>
                }
              }
            </article>
          }
        </div>
        <div class="row mt-32">
          <a class="btn btn--secondary" routerLink="/user-stories">{{ content.locale(site?.uiText?.storiesTitle) }} <span class="arrow">→</span></a>
        </div>
      </div>
    </section>
  `,
})
export class ShowcasePageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sanitizer = inject(DomSanitizer);

  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;
  /** @description The live demo registry, once loaded. */
  demos?: DemoRegistry;
  /** @description The (at most six) showcase highlights. */
  highlights: ShowcaseHighlight[] = [];
  /** @description Per-demo flag marking a demo as iframe-loaded. */
  loaded: Record<string, boolean> = {};
  /** @description Per-demo flag marking a demo whose embed failed. */
  failed: Record<string, boolean> = {};
  /** @description Per-demo allowlisted, sanitized iframe resource URL (or null when rejected). */
  safeSources: Record<string, SafeResourceUrl | null> = {};
  /** @description Per-demo allowlisted external link target (or null when rejected). */
  openLinks: Record<string, string | null> = {};
  /** @description Per-highlight active code-example index. */
  codeIndex: Record<string, number> = {};
  /** @description The pretty-printed React swap contract. */
  reactContract = '';
  /** @description Pending per-demo fallback timers, cleared on destroy. */
  private readonly embedFallbackTimers = new Map<string, ReturnType<typeof setTimeout>>();

  /**
   * @description Registers the destroy cleanup, sets the page title and
   * subscribes to the site, demo and showcase streams.
   * @returns {void}
   */
  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      for (const timer of this.embedFallbackTimers.values()) clearTimeout(timer);
      this.embedFallbackTimers.clear();
    });
    this.seo.set('document.showcase');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.content.demos.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((demos) => {
      this.demos = demos;
      this.safeSources = {};
      this.openLinks = {};
      for (const demo of demos.iframes) {
        this.safeSources[demo.id] = this.toSafeResourceUrl(demo.src);
        this.openLinks[demo.id] = this.toSafeOpenLink(demo.openUrl);
      }
      this.reactContract = JSON.stringify(
        { renderer: demos.reactSwap.renderer, status: demos.reactSwap.status, contract: demos.reactSwap.contract },
        null,
        2
      );
    });
    this.content.showcase.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((highlights) => {
      this.highlights = highlights.slice(0, 6);
    });
  }

  /**
   * @description Marks a demo iframe URL as a trusted resource URL, but only
   * when its scheme is HTTPS and its hostname is on the explicit allowlist.
   * @param {string} src - The demo embed URL read from the registry.
   * @returns {SafeResourceUrl|null} The trusted resource URL, or `null` so the
   * caller fails closed to the static preview.
   * @private
   */
  private toSafeResourceUrl(src: string): SafeResourceUrl | null {
    if (!isAllowedDemoUrl(src)) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(src);
  }

  /**
   * @description Validates a demo external link target against the same
   * HTTPS + hostname allowlist before it is used as an `href`.
   * @param {string} url - The demo `openUrl` read from the registry.
   * @returns {string|null} The validated URL, or `null` so no link is rendered.
   * @private
   */
  private toSafeOpenLink(url: string): string | null {
    return isAllowedDemoUrl(url) ? url : null;
  }

  /**
   * @description Loads a demo's live iframe and arms its fallback timer.
   * @summary Clears any prior failure, marks the demo loaded, and schedules
   * {@link failDemo} after 20 seconds in case neither `load` nor `error` fires.
   * A demo whose `src` failed the allowlist check never mounts and stays on the
   * static fallback in the failed state.
   * @param {string} id - The demo id.
   * @returns {void}
   */
  load(id: string): void {
    if (!this.safeSources[id]) {
      this.loaded[id] = false;
      this.failed[id] = true;
      return;
    }
    this.failed[id] = false;
    this.loaded[id] = true;
    this.clearEmbedTimer(id);
    this.embedFallbackTimers.set(
      id,
      setTimeout(() => this.failDemo(id), 20000)
    );
  }

  /**
   * @description Handles a successful iframe load by clearing its fallback timer.
   * @param {string} id - The demo id that loaded.
   * @returns {void}
   */
  onIframeLoaded(id: string): void {
    this.clearEmbedTimer(id);
  }

  /**
   * @description Handles an iframe error by switching the demo to its fallback.
   * @param {string} id - The demo id that failed.
   * @returns {void}
   */
  onIframeFailed(id: string): void {
    this.failDemo(id);
  }

  /**
   * @description Marks a demo as failed and reverts it to the static fallback.
   * @param {string} id - The demo id to fail.
   * @returns {void}
   * @private
   */
  private failDemo(id: string): void {
    this.clearEmbedTimer(id);
    this.loaded[id] = false;
    this.failed[id] = true;
  }

  /**
   * @description Clears and forgets the fallback timer of a demo.
   * @param {string} id - The demo id whose timer is cleared.
   * @returns {void}
   * @private
   */
  private clearEmbedTimer(id: string): void {
    const timer = this.embedFallbackTimers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.embedFallbackTimers.delete(id);
    }
  }

  /**
   * @description Normalizes the modules a highlight references.
   * @summary Accepts either an array or a comma-separated string and trims each
   * token.
   * @param {ShowcaseHighlight} highlight - The highlight whose modules are read.
   * @returns {string[]} The referenced module names.
   */
  modulesOf(highlight: ShowcaseHighlight): string[] {
    if (Array.isArray(highlight.modules)) return highlight.modules;
    if (typeof highlight.modules === 'string') return highlight.modules.split(',').map((m) => m.trim());
    return [];
  }
}
