/**
 * @module tests/unit/slogan-selection.test
 * @description Unit tests for the pure slogan selection policy of the rev-5
 * rotating footer ({@link scopeModuleFromUrl}, {@link sloganText},
 * {@link sloganPool}, {@link selectSlogan}).
 * @summary Exercises route scoping, EN/PT resolution, generic vs module-scoped
 * pools, the English fallback, deterministic RNG selection and the no-immediate-
 * repeat rule, plus the real `slogans.json`/`modules.json` assets.
 */
import fs from 'node:fs';
import path from 'node:path';

import {
  SloganCatalog,
  scopeModuleFromUrl,
  selectSlogan,
  sloganPool,
  sloganText,
} from '../../src/app/services/slogan-selection';

const ROOT = path.resolve(__dirname, '../..');
const CATALOG: SloganCatalog = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/assets/data/slogans.json'), 'utf-8')
);
const MODULES: { name: string }[] = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/assets/data/modules.json'), 'utf-8')
);

/**
 * Builds a deterministic RNG that always returns the given value.
 * @param {number} value - The constant value in `[0, 1)`.
 * @returns {Function} An RNG returning `value`.
 */
const fixed = (value: number) => () => value;
/**
 * Builds an RNG that walks the given sequence, repeating its last value.
 * @param {number[]} values - The values to return in order.
 * @returns {Function} A stateful RNG over `values`.
 */
const sequence = (values: number[]) => {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
};

/**
 * @description A small fixed catalog (global + two modules) used by the policy
 * tests.
 * @constant
 * @type {SloganCatalog}
 */
const SAMPLE: SloganCatalog = {
  global: [{ Slogan: 'global one' }, { Slogan: 'global two', SloganPt: 'global pt' }],
  alpha: [{ Slogan: 'alpha one' }, { Slogan: 'alpha two', SloganPt: 'alpha pt' }],
  beta: [{ Slogan: 'beta one', SloganPt: 'beta pt' }],
};

describe('scopeModuleFromUrl', () => {
  it('scopes /modules/:name to that module', () => {
    expect(scopeModuleFromUrl('/modules/core')).toBe('core');
    expect(scopeModuleFromUrl('/modules/for-angular?tab=api')).toBe('for-angular');
    expect(scopeModuleFromUrl('/modules/core#main-apis')).toBe('core');
  });

  it('scopes integrations routes to the integrations module', () => {
    expect(scopeModuleFromUrl('/integrations')).toBe('integrations');
    expect(scopeModuleFromUrl('/integrations/keycloak')).toBe('integrations');
    expect(scopeModuleFromUrl('/modules/integrations')).toBe('integrations');
  });

  it('treats the module index and every other page as generic', () => {
    expect(scopeModuleFromUrl('/modules')).toBeNull();
    expect(scopeModuleFromUrl('/')).toBeNull();
    expect(scopeModuleFromUrl('/apps')).toBeNull();
    expect(scopeModuleFromUrl('/apps/harness')).toBeNull();
    expect(scopeModuleFromUrl('/features')).toBeNull();
    expect(scopeModuleFromUrl('/news?page=2')).toBeNull();
  });
});

describe('sloganText', () => {
  it('returns the localized PT form and the English form for EN', () => {
    expect(sloganText({ Slogan: 'en', SloganPt: 'pt' }, 'en')).toBe('en');
    expect(sloganText({ Slogan: 'en', SloganPt: 'pt' }, 'pt')).toBe('pt');
  });

  it('does not fall back to English for PT unless asked', () => {
    expect(sloganText({ Slogan: 'en only' }, 'pt')).toBeNull();
    expect(sloganText({ Slogan: 'en only' }, 'pt', true)).toBe('en only');
  });
});

describe('sloganPool', () => {
  it('spans every module on a generic page', () => {
    const pool = sloganPool(SAMPLE, null, 'en');
    expect(pool).toEqual(expect.arrayContaining(['global one', 'alpha one', 'beta one']));
    expect(pool.length).toBe(5);
  });

  it('is limited to the scoped module on a module page', () => {
    const pool = sloganPool(SAMPLE, 'alpha', 'en');
    expect(pool).toEqual(['alpha one', 'alpha two']);
    expect(pool).not.toContain('beta one');
    expect(pool).not.toContain('global one');
  });

  it('uses only localized PT entries when available', () => {
    expect(sloganPool(SAMPLE, 'alpha', 'pt')).toEqual(['alpha pt']);
    expect(sloganPool(SAMPLE, null, 'pt')).toEqual(
      expect.arrayContaining(['global pt', 'alpha pt', 'beta pt'])
    );
    expect(sloganPool(SAMPLE, null, 'pt')).not.toContain('alpha one');
  });

  it('falls back to English when the scoped module has no PT entries', () => {
    const catalog: SloganCatalog = { gamma: [{ Slogan: 'gamma en' }], global: [{ Slogan: 'global en' }] };
    expect(sloganPool(catalog, 'gamma', 'pt')).toEqual(['gamma en']);
  });

  it('falls back to the generic pool when the scoped module has no slogans', () => {
    const pool = sloganPool(SAMPLE, 'missing-module', 'en');
    expect(pool).toEqual(expect.arrayContaining(['global one', 'alpha one', 'beta one']));
  });

  it('provides EN and PT pools for every roster module', () => {
    for (const { name } of MODULES) {
      expect(sloganPool(CATALOG, name, 'en').length).toBeGreaterThan(0);
      expect(sloganPool(CATALOG, name, 'pt').length).toBeGreaterThan(0);
    }
  });

  it('spans multiple modules on the real generic pool', () => {
    const pool = sloganPool(CATALOG, null, 'en');
    expect(pool).toContain((CATALOG.core || [])[0].Slogan);
    expect(pool).toContain((CATALOG.utils || [])[0].Slogan);
  });
});

describe('selectSlogan', () => {
  it('returns null for an empty catalog', () => {
    expect(selectSlogan({}, { module: 'core' })).toBeNull();
    expect(selectSlogan({}, {})).toBeNull();
  });

  it('is deterministic for an injected RNG', () => {
    const catalog: SloganCatalog = { a: [{ Slogan: 'a' }, { Slogan: 'b' }, { Slogan: 'c' }] };
    expect(selectSlogan(catalog, { rng: fixed(0) })).toBe('a');
    expect(selectSlogan(catalog, { rng: fixed(0.5) })).toBe('b');
    expect(selectSlogan(catalog, { rng: fixed(0.99) })).toBe('c');
    expect(selectSlogan(catalog, { rng: sequence([0.99, 0.5]) })).toBe('c');
  });

  it('never immediately repeats a slogan when alternatives exist', () => {
    const first = selectSlogan(SAMPLE, { module: 'alpha', rng: fixed(0) });
    const second = selectSlogan(SAMPLE, { module: 'alpha', previous: first, rng: fixed(0) });
    expect(second).not.toBe(first);
    const third = selectSlogan(SAMPLE, { module: 'alpha', previous: second, rng: fixed(0) });
    expect(third).not.toBe(second);
  });

  it('allows a repeat only when the pool has a single slogan', () => {
    const catalog: SloganCatalog = { solo: [{ Slogan: 'only' }] };
    const first = selectSlogan(catalog, { module: 'solo', rng: fixed(0) });
    const second = selectSlogan(catalog, { module: 'solo', previous: first, rng: fixed(0) });
    expect(second).toBe(first);
  });

  it('rotates across navigation on the real generic pool without repeating', () => {
    let previous: string | null = null;
    const seen: string[] = [];
    const rng = sequence([0, 0, 0, 0, 0]);
    for (let i = 0; i < 6; i++) {
      const next = selectSlogan(CATALOG, { previous, rng });
      expect(next).not.toBeNull();
      if (previous) expect(next).not.toBe(previous);
      previous = next;
      seen.push(next as string);
    }
    expect(new Set(seen).size).toBeGreaterThan(1);
  });

  it('keeps module pages within the module pool across rotations', () => {
    const allowed = new Set(sloganPool(CATALOG, 'core', 'en'));
    let previous: string | null = null;
    for (let i = 0; i < 6; i++) {
      const next = selectSlogan(CATALOG, { module: 'core', previous, rng: fixed(i / 6) });
      expect(next).not.toBeNull();
      expect(allowed.has(next as string)).toBe(true);
      previous = next;
    }
  });

  it('selects from the PT pool for the pt locale', () => {
    const allowed = new Set(sloganPool(CATALOG, 'core', 'pt'));
    const next = selectSlogan(CATALOG, { module: 'core', locale: 'pt', rng: fixed(0) });
    expect(next).not.toBeNull();
    expect(allowed.has(next as string)).toBe(true);
  });
});
