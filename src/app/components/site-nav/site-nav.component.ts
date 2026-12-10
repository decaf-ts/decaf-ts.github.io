import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { ContentService, NavItem, SiteConfig } from '../../services/content.service';

/**
 * @module app/components/SiteNavComponent
 * @description Persistent site navigation: the brand, the primary links, the
 * GitHub/CTA actions, the EN/PT language toggle and the mobile menu.
 */

/**
 * @description Angular component rendering the primary navigation bar.
 * @summary Loads the navigation items and CTA from the site config through
 * {@link ContentService}, tracks the active route to highlight the current link,
 * and exposes a two-language (EN/PT) toggle that persists the choice to
 * `localStorage` and updates the `TranslateService`. The mobile menu is a
 * component-local boolean.
 * @class
 * @example
 * <app-site-nav></app-site-nav>
 */
@Component({
  selector: 'app-site-nav',
  standalone: true,
  imports: [RouterLink],
  template: `
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-nav">
      <div class="site-nav__inner">
        <a class="site-nav__brand" routerLink="/" aria-label="decaf-ts home">
          <img class="site-nav__mark" src="assets/logo_short.svg" alt="" aria-hidden="true" />
          <span>decaf</span>
        </a>

        <nav class="site-nav__links" aria-label="Primary">
          @for (item of nav; track item.key) {
            <a
              class="site-nav__link"
              [class.site-nav__link--active]="isActive(item.href)"
              [routerLink]="item.href"
              >{{ content.locale(item.label) }}</a
            >
          }
        </nav>

        <div class="site-nav__right">
          @if (site) {
            <a
              class="site-nav__meta site-nav__meta--stars"
              [href]="site.github.url"
              target="_blank"
              rel="noopener noreferrer"
              >GitHub <span aria-hidden="true">★</span></a
            >
          }
          <span class="site-nav__locale" aria-label="Language">
            <button type="button" [attr.aria-pressed]="lang === 'en'" (click)="select('en')">EN</button>
            <span aria-hidden="true">/</span>
            <button type="button" [attr.aria-pressed]="lang === 'pt'" (click)="select('pt')">PT</button>
          </span>
          @if (site) {
            <a class="btn btn--sm hide-sm" [routerLink]="site.cta.href">{{ content.locale(site.cta.label) }}</a>
          }
          <button
            class="site-nav__toggle"
            type="button"
            [attr.aria-expanded]="open"
            aria-controls="site-nav-mobile"
            (click)="open = !open"
          >
            {{ content.locale(site?.labels?.menu) }}
          </button>
        </div>
      </div>

      <div class="site-nav__mobile" id="site-nav-mobile" [attr.data-open]="open" [attr.aria-hidden]="!open">
        @for (item of nav; track item.key) {
          <a [routerLink]="item.href" (click)="open = false">{{ content.locale(item.label) }}</a>
        }
        @if (site) {
          <a [href]="site.github.url" target="_blank" rel="noopener noreferrer">GitHub</a>
          <div class="site-nav__mobile-actions">
            <a class="btn btn--sm" [routerLink]="site.cta.href" (click)="open = false">{{
              content.locale(site.cta.label)
            }}</a>
            <span class="site-nav__locale" aria-label="Language">
              <button type="button" [attr.aria-pressed]="lang === 'en'" (click)="select('en')">EN</button>
              <span aria-hidden="true">/</span>
              <button type="button" [attr.aria-pressed]="lang === 'pt'" (click)="select('pt')">PT</button>
            </span>
          </div>
        }
      </div>
    </header>
  `,
})
export class SiteNavComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;
  /** @description The primary navigation items. */
  nav: NavItem[] = [];
  /** @description Whether the mobile menu is open. */
  open = false;
  /** @description The active display language. */
  lang: 'en' | 'pt' = 'en';

  /**
   * @description Initializes the language and subscribes to the site and
   * language-change streams.
   * @returns {void}
   */
  ngOnInit(): void {
    this.lang = this.content.lang as 'en' | 'pt';
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => {
      this.site = site;
      this.nav = site.nav;
    });
    this.translate.onLangChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.lang = this.content.lang as 'en' | 'pt';
    });
  }

  /**
   * @description Whether a navigation link matches the current route.
   * @summary The query string is ignored; the root link only matches `/`, other
   * links match their exact path or a nested path prefix.
   * @param {string} href - The link target path.
   * @returns {boolean} `true` when the link is the active route.
   */
  isActive(href: string): boolean {
    const path = this.router.url.split('?')[0];
    if (href === '/') return path === '/';
    return path === href || path.startsWith(href + '/');
  }

  /**
   * @description Switches the active language and persists the choice.
   * @summary Selects `pt_pt` or `en_us` in the `TranslateService`, best-effort
   * stores the locale code under `site-locale`, and updates the local language.
   * @param {'en' | 'pt'} lang - The language to activate.
   * @returns {void}
   */
  select(lang: 'en' | 'pt'): void {
    this.translate.use(lang === 'pt' ? 'pt_pt' : 'en_us');
    try {
      window.localStorage.setItem('site-locale', lang === 'pt' ? 'pt_pt' : 'en_us');
    } catch {
      // storage unavailable
    }
    this.lang = lang;
  }
}
