/**
 * @module app/services/slogan-selection
 * @description Deterministic, framework-free slogan selection used by the
 * rotating footer and its unit tests.
 * @summary The rev-5 footer must draw a slogan from every module on generic
 * pages and only from the active module on module-scoped pages, rotate it on
 * every route change without an immediate repeat, and keep EN/PT pools. This
 * module owns that policy as pure functions with an injectable RNG so it can be
 * exercised deterministically without Angular, HTTP or the DOM.
 */

/**
 * @description One slogan catalog entry from `assets/data/slogans.json`.
 * @summary `Slogan`/`text` are the English forms; `SloganPt`/`textPt` are the
 * optional Portuguese forms. Older dependency catalogs only ship the English
 * form, so the PT reader falls back to English when a localized entry is
 * missing.
 * @interface SloganEntry
 * @memberOf module:app/services/slogan-selection
 */
export interface SloganEntry {
  Slogan?: string;
  SloganPt?: string;
  text?: string;
  textPt?: string;
  Tags?: string;
}

/**
 * @description The per-module slogan catalog (`module name -> entries`),
 * including the `global` module-neutral pool.
 * @typedef {Record<string, SloganEntry[]>} SloganCatalog
 * @memberOf module:app/services/slogan-selection
 */
export type SloganCatalog = Record<string, SloganEntry[]>;

/**
 * @description The two supported content languages.
 * @typedef {'en' | 'pt'} SloganLocale
 * @memberOf module:app/services/slogan-selection
 */
export type SloganLocale = 'en' | 'pt';

/**
 * @description Options of {@link selectSlogan}.
 * @interface SelectSloganOptions
 * @memberOf module:app/services/slogan-selection
 */
export interface SelectSloganOptions {
  /** The active module (from the route), or `null`/`undefined` for a generic page. */
  module?: string | null;
  /** The active content language. Defaults to `en`. */
  locale?: SloganLocale;
  /** The previously rendered slogan, excluded to avoid an immediate repeat. */
  previous?: string | null;
  /** Injectable random source in `[0, 1)`. Defaults to `Math.random`. */
  rng?: () => number;
}

/**
 * @description Resolves the display text of one slogan entry for a locale.
 * @summary For `pt` the localized field wins; `fallback` allows an English form
 * when the localized one is missing (used only when a module has no localized
 * slogans at all so the footer still renders).
 * @param {SloganEntry|undefined} entry - The catalog entry.
 * @param {SloganLocale} locale - The target locale.
 * @param {boolean} [fallback] - Whether to fall back to the English form.
 * @returns {string|null} The slogan text, or `null` when none exists.
 */
export function sloganText(
  entry: SloganEntry | undefined,
  locale: SloganLocale,
  fallback = false
): string | null {
  if (!entry) return null;
  if (locale === 'pt') {
    const pt = entry.SloganPt || entry.textPt;
    if (pt) return pt;
    if (!fallback) return null;
  }
  return entry.Slogan || entry.text || null;
}

/**
 * @description Derives the module scope of a route URL.
 * @summary `/modules/:name` scopes to that module; the `/modules/integrations`
 * alias and any `/integrations/...` page scope to the `integrations` module. All
 * other routes (home, `/apps`, `/apps/:id`, `/features`, ...) are generic and
 * return `null`.
 * @param {string} url - The active router URL (may include query/fragment).
 * @returns {string|null} The scoped module name, or `null` for a generic page.
 */
export function scopeModuleFromUrl(url: string): string | null {
  const path = (url || '').split('?')[0].split('#')[0];
  const segments = path.split('/').filter(Boolean);
  if (!segments.length) return null;
  if (segments[0] === 'modules') {
    const name = segments[1];
    if (!name) return null;
    return name === 'integrations' ? 'integrations' : decodeURIComponent(name);
  }
  if (segments[0] === 'integrations') return 'integrations';
  return null;
}

/**
 * @description Collects the localized slogan texts of the catalog keys.
 * @param {SloganCatalog} catalog - The full slogan catalog.
 * @param {string[]} keys - The module keys to include.
 * @param {SloganLocale} locale - The target locale.
 * @param {boolean} fallback - Whether to fall back to English per entry.
 * @returns {string[]} The de-duplicated slogan pool.
 */
function collect(catalog: SloganCatalog, keys: string[], locale: SloganLocale, fallback: boolean): string[] {
  const seen = new Set<string>();
  const pool: string[] = [];
  for (const key of keys) {
    for (const entry of catalog[key] || []) {
      const text = sloganText(entry, locale, fallback);
      if (text && !seen.has(text)) {
        seen.add(text);
        pool.push(text);
      }
    }
  }
  return pool;
}

/**
 * @description Builds the eligible slogan pool for a scope and locale.
 * @summary A module scope draws only from that module's entries; a generic
 * scope draws from every module (including the `global` pool). A scoped module
 * with no slogans falls back to the generic pool so the footer never blanks. If
 * the requested locale has no localized entries, the English entries are used.
 * @param {SloganCatalog} catalog - The full slogan catalog.
 * @param {string|null|undefined} module - The active module scope.
 * @param {SloganLocale} locale - The target locale.
 * @returns {string[]} The eligible, de-duplicated slogan pool.
 */
export function sloganPool(
  catalog: SloganCatalog,
  module: string | null | undefined,
  locale: SloganLocale
): string[] {
  const scoped = (module || '').trim();
  const keys = scoped ? (catalog[scoped] ? [scoped] : []) : Object.keys(catalog);
  let pool = collect(catalog, keys, locale, false);
  if (!pool.length) pool = collect(catalog, keys, locale, true);
  if (!pool.length && scoped) {
    const allKeys = Object.keys(catalog);
    pool = collect(catalog, allKeys, locale, false);
    if (!pool.length) pool = collect(catalog, allKeys, locale, true);
  }
  return pool;
}

/**
 * @description Picks the next slogan for a scope, locale and previous value.
 * @summary Deterministic for a given catalog, options and RNG. The previous
 * slogan is excluded when at least one alternative exists, so navigation never
 * repeats it immediately. A pure function: it performs no I/O and mutates
 * nothing.
 * @param {SloganCatalog} catalog - The full slogan catalog.
 * @param {SelectSloganOptions} [options] - Scope, locale, previous value and RNG.
 * @returns {string|null} The selected slogan, or `null` for an empty catalog.
 */
export function selectSlogan(catalog: SloganCatalog, options: SelectSloganOptions = {}): string | null {
  const locale: SloganLocale = options.locale === 'pt' ? 'pt' : 'en';
  const rng = typeof options.rng === 'function' ? options.rng : Math.random;
  const pool = sloganPool(catalog, options.module, locale);
  if (!pool.length) return null;
  const previous = options.previous;
  const alternatives = previous && pool.length > 1 ? pool.filter((slogan) => slogan !== previous) : pool;
  const candidates = alternatives.length ? alternatives : pool;
  const raw = Math.floor(rng() * candidates.length);
  const index = Math.min(Math.max(raw, 0), candidates.length - 1);
  return candidates[index];
}
