/**
 * @module tests/slogans.service.test
 * @description Unit tests for the rev-5 {@link SloganService}, which wraps the
 * pure selection policy with lazy `assets/data/slogans.json` loading.
 * @summary Verifies the removed legacy module bias, the empty-catalog result,
 * generic vs module-scoped pools, the no-immediate-repeat rotation, the PT pool,
 * the generic fallback and route-scope derivation, using the real catalog asset.
 */
import fs from 'node:fs';
import path from 'node:path';

jest.mock('@angular/core', () => ({
  Injectable: () => (target: unknown) => target,
}));

import { SloganService } from '../src/app/services/slogans.service';

const CATALOG: Record<string, { Slogan?: string; SloganPt?: string; text?: string }[]> = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../src/assets/data/slogans.json'), 'utf-8')
);

/**
 * Replaces the global `fetch` with a stub that resolves the given catalog.
 * @param {unknown} catalog - The catalog JSON the stubbed fetch should return.
 * @returns {void}
 */
function stubFetch(catalog: unknown): void {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => catalog,
  }) as unknown as typeof fetch;
}

/**
 * Builds a deterministic RNG that always returns the given value.
 * @param {number} value - The constant value in `[0, 1)`.
 * @returns {Function} An RNG returning `value`.
 */
const fixed = (value: number) => () => value;

describe('SloganService', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('no longer exposes the old 0.7 module bias', () => {
    const service = new SloganService() as unknown as Record<string, unknown>;
    expect(service.moduleBias).toBeUndefined();
  });

  it('returns null when there is no catalog', async () => {
    stubFetch({});
    const service = new SloganService();
    expect(await service.select({ module: 'decoration' })).toBeNull();
    expect(await service.select()).toBeNull();
  });

  it('draws generic-page slogans from every module', async () => {
    stubFetch(CATALOG);
    const service = new SloganService();
    const all = Object.values(CATALOG)
      .flat()
      .map((entry) => entry.Slogan || entry.text)
      .filter(Boolean);
    for (let i = 0; i < 20; i++) {
      const slogan = await service.select({ rng: fixed(i / 20) });
      expect(slogan).not.toBeNull();
      expect(all).toContain(slogan);
    }
  });

  it('limits module-page slogans to the active module', async () => {
    stubFetch(CATALOG);
    const service = new SloganService();
    const modulePool = (CATALOG.decoration ?? []).map((entry) => entry.Slogan || entry.text).filter(Boolean);
    const other = new Set(
      (CATALOG.utils ?? []).map((entry) => entry.Slogan || entry.text).filter(Boolean)
    );
    for (let i = 0; i < 20; i++) {
      const slogan = await service.select({ module: 'decoration', rng: fixed(i / 20) });
      expect(modulePool).toContain(slogan);
      if (!modulePool.includes(slogan as string)) expect(other).not.toContain(slogan);
    }
  });

  it('avoids an immediate repeat when alternatives exist', async () => {
    stubFetch(CATALOG);
    const service = new SloganService();
    const first = await service.select({ module: 'decoration', rng: fixed(0) });
    const second = await service.select({ module: 'decoration', previous: first, rng: fixed(0) });
    expect(second).not.toBe(first);
  });

  it('uses the PT pool when the locale is pt', async () => {
    stubFetch(CATALOG);
    const service = new SloganService();
    const pool = await service.pool('decoration', 'pt');
    const slogan = await service.select({ module: 'decoration', locale: 'pt', rng: fixed(0) });
    expect(pool.length).toBeGreaterThan(0);
    expect(pool).toContain(slogan);
  });

  it('falls back to the generic pool when a module has no slogans', async () => {
    stubFetch({ decoration: [], utils: CATALOG.utils });
    const service = new SloganService();
    const slogan = await service.select({ module: 'decoration', rng: fixed(0) });
    expect(slogan).not.toBeNull();
    expect((CATALOG.utils ?? []).map((entry) => entry.Slogan || entry.text)).toContain(slogan);
  });

  it('normalizes entries exposing the text property instead of Slogan', async () => {
    stubFetch({ a: [{ text: 'fallback text field' }], b: [{ Slogan: 'canonical' }] });
    const service = new SloganService();
    expect(await service.select({ module: 'a', rng: fixed(0) })).toBe('fallback text field');
    expect(await service.select({ module: 'b', rng: fixed(0) })).toBe('canonical');
  });

  it('derives the route scope', () => {
    const service = new SloganService();
    expect(service.scopeOf('/modules/core')).toBe('core');
    expect(service.scopeOf('/integrations/keycloak')).toBe('integrations');
    expect(service.scopeOf('/apps/harness')).toBeNull();
    expect(service.scopeOf('/')).toBeNull();
  });
});
