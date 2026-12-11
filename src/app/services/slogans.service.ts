import { Injectable } from '@angular/core';
import {
  SloganCatalog,
  SloganLocale,
  selectSlogan,
  sloganPool,
  scopeModuleFromUrl,
} from './slogan-selection';

/**
 * @module app/services/SloganService
 * @description Loads the build-time `assets/data/slogans.json` slogan catalog and
 * exposes the deterministic, scope-correct selection used by the footer.
 * @summary Generic pages draw from every module; module pages draw only from the
 * active module; selection excludes the previous slogan when alternatives exist.
 * The selection policy itself is the pure {@link selectSlogan} function so it is
 * unit-testable with an injected RNG.
 */
@Injectable({
  providedIn: 'root',
})
export class SloganService {
  private catalog?: SloganCatalog;
  private loading?: Promise<SloganCatalog>;

  /**
   * @description Selects the next slogan for a scope and locale.
   * @param {Object} [options] - Selection options.
   * @param {string|null} [options.module] - Active module scope (route-derived).
   * @param {SloganLocale} [options.locale] - Active content language.
   * @param {string|null} [options.previous] - Previously rendered slogan.
   * @param {Function} [options.rng] - Injectable random source returning a number in `[0, 1)`.
   * @returns {Promise<string|null>} The selected slogan, or `null` without a catalog.
   */
  async select(options: {
    module?: string | null;
    locale?: SloganLocale;
    previous?: string | null;
    rng?: () => number;
  } = {}): Promise<string | null> {
    const catalog = await this.catalogPromise();
    return selectSlogan(catalog, options);
  }

  /**
   * @description Backwards-compatible alias of {@link select}.
   * @param {string} [module] - Optional module scope.
   * @param {SloganLocale} [locale] - Active content language.
   * @param {string|null} [previous] - Previously rendered slogan.
   * @returns {Promise<string|null>} The selected slogan, or `null`.
   */
  async slogan(module?: string, locale?: SloganLocale, previous?: string | null): Promise<string | null> {
    return this.select({ module, locale, previous });
  }

  /**
   * @description The eligible slogan pool for a scope and locale.
   * @param {string|null} [module] - Active module scope (route-derived).
   * @param {SloganLocale} [locale] - Active content language.
   * @returns {Promise<string[]>} The de-duplicated eligible pool.
   */
  async pool(module: string | null | undefined, locale: SloganLocale = 'en'): Promise<string[]> {
    const catalog = await this.catalogPromise();
    return sloganPool(catalog, module, locale);
  }

  /**
   * @description Derives the module scope from a route URL.
   * @param {string} url - The active router URL.
   * @returns {string|null} The scoped module, or `null` for a generic page.
   */
  scopeOf(url: string): string | null {
    return scopeModuleFromUrl(url);
  }

  private async catalogPromise(): Promise<SloganCatalog> {
    if (this.catalog) return this.catalog;
    if (!this.loading) {
      this.loading = this.loadCatalog();
    }
    return this.loading;
  }

  /**
   * @description Loads the slogans catalog asset once, caching the result.
   * @returns {Promise<SloganCatalog>} The parsed catalog (empty on failure).
   */
  private async loadCatalog(): Promise<SloganCatalog> {
    let catalog: SloganCatalog = {};
    try {
      const response = await fetch('assets/data/slogans.json');
      if (response.ok) {
        catalog = (await response.json()) as SloganCatalog;
      }
    } catch {
      // missing/invalid catalog asset — fall back to an empty catalog
      catalog = {};
    }
    this.catalog = catalog || {};
    this.loading = undefined;
    return this.catalog;
  }
}
