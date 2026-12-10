import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ContentService, SiteConfig } from '../../services/content.service';

/**
 * @module app/components/SiteFooterComponent
 * @description Persistent site footer: brand blurb plus the Product, Resources,
 * Company and Legal link columns.
 */

/**
 * @description One footer link entry.
 * @summary Either an i18n `labelKey` or a literal `label` provides the visible
 * text; `fragment` optionally targets an in-page anchor and external `href`s are
 * opened in a new tab.
 * @interface FootLink
 * @memberOf module:app/components/SiteFooterComponent
 */
interface FootLink {
  labelKey?: string;
  label?: string;
  href: string;
  fragment?: string;
}

/**
 * @description Angular component rendering the site footer.
 * @summary Injects {@link ContentService} for the brand/site data and
 * `TranslateService` for the column labels. The four link groups are static
 * declarations; {@link labelOf} resolves translated or literal labels and
 * {@link isExternal} decides between router and external links.
 * @class
 * @example
 * <app-site-footer></app-site-footer>
 */
@Component({
  selector: 'app-site-footer',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <footer class="site-footer">
      <div class="container">
        <div class="site-footer__grid">
          <div class="site-footer__brand">
            <a class="site-nav__brand" routerLink="/" aria-label="decaf-ts home">
              <img class="site-nav__mark" src="assets/logo_short.svg" alt="" aria-hidden="true" />
              <span>decaf</span>
            </a>
            <p>{{ 'footer.description' | translate }}</p>
            <p>{{ 'footer.free_note' | translate }}</p>
          </div>

          <div class="site-footer__col">
            <h3>{{ 'footer.col.product' | translate }}</h3>
            @for (link of product; track link.href) {
              <a [routerLink]="link.href" [fragment]="link.fragment">{{ labelOf(link) }}</a>
            }
          </div>
          <div class="site-footer__col">
            <h3>{{ 'footer.col.resources' | translate }}</h3>
            @for (link of resources; track link.href) {
              <a [routerLink]="link.href">{{ labelOf(link) }}</a>
            }
          </div>
          <div class="site-footer__col">
            <h3>{{ 'footer.col.company' | translate }}</h3>
            @for (link of company; track link.href) {
              @if (isExternal(link.href)) {
                <a [href]="link.href" target="_blank" rel="noopener noreferrer">{{ labelOf(link) }}</a>
              } @else {
                <a [routerLink]="link.href">{{ labelOf(link) }}</a>
              }
            }
          </div>
          <div class="site-footer__col">
            <h3>{{ 'footer.col.legal' | translate }}</h3>
            @for (link of legal; track link.href) {
              <a [routerLink]="link.href" [fragment]="link.fragment">{{ labelOf(link) }}</a>
            }
          </div>
        </div>

        <div class="site-footer__bottom">
          <span>{{ 'footer.copyright' | translate }}</span>
        </div>
      </div>
    </footer>
  `,
})
export class SiteFooterComponent implements OnInit {
  /** @description The shared content gateway. */
  readonly content = inject(ContentService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;

  /** @description The "Product" footer links. */
  readonly product: FootLink[] = [
    { labelKey: 'footer.product.modules', href: '/modules' },
    { labelKey: 'footer.product.features', href: '/features' },
    { labelKey: 'footer.product.showcase', href: '/showcase' },
    { labelKey: 'footer.product.apps', href: '/apps' },
    { labelKey: 'footer.product.pricing', href: '/license' },
  ];

  /** @description The "Resources" footer links. */
  readonly resources: FootLink[] = [
    { labelKey: 'footer.resources.documentation', href: '/documentation' },
    { labelKey: 'footer.resources.news', href: '/news' },
    { labelKey: 'footer.resources.community', href: '/community' },
    { label: 'Plugins', href: '/plugins' },
    { label: 'FAQ', href: '/faq' },
    { label: 'User stories', href: '/user-stories' },
  ];

  /** @description The "Company" footer links. */
  readonly company: FootLink[] = [
    { labelKey: 'footer.company.enterprise', href: '/enterprise' },
    { labelKey: 'footer.company.contact', href: '/enterprise#contact' },
    { labelKey: 'footer.company.github', href: 'https://github.com/decaf-ts' },
  ];

  /** @description The "Legal" footer links. */
  readonly legal: FootLink[] = [
    { labelKey: 'footer.legal.terms', href: '/license', fragment: 'terms' },
    { labelKey: 'footer.legal.privacy', href: '/license', fragment: 'terms' },
    { labelKey: 'footer.legal.cookies', href: '/license', fragment: 'terms' },
    { labelKey: 'footer.legal.gdpr', href: '/license', fragment: 'terms' },
    { labelKey: 'footer.legal.license', href: '/license' },
  ];

  /**
   * @description Subscribes to the site config and the language-change stream so
   * the footer re-renders on locale changes.
   * @returns {void}
   */
  ngOnInit(): void {
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.translate.onLangChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => undefined);
  }

  /**
   * @description Resolves the visible label of a footer link.
   * @summary Returns the translated `labelKey` when it resolves to a string,
   * falling back to the key itself so a missing translation is still legible;
   * otherwise returns the literal `label` or an empty string.
   * @param {FootLink} link - The footer link entry.
   * @returns {string} The label to render.
   */
  labelOf(link: FootLink): string {
    if (link.labelKey) {
      const current = this.translate.instant(link.labelKey);
      return typeof current === 'string' && current !== link.labelKey ? current : link.labelKey;
    }
    return link.label || '';
  }

  /**
   * @description Whether a footer link points outside the app.
   * @param {string} href - The link target.
   * @returns {boolean} `true` for an absolute `http(s)` URL.
   */
  isExternal(href: string): boolean {
    return href.startsWith('http');
  }
}
