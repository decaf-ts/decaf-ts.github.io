/**
 * Rev-5 E2E proof for the rotating, module-scoped footer slogan and the full
 * application showcase pages (`/apps`, `/apps/:id`).
 *
 * Slogan rules under test (SAA-3549):
 *  - generic pages draw from any module;
 *  - module pages (`/modules/:name`, `/integrations...`) draw only from that module;
 *  - every route change rotates the slogan without an immediate repeat;
 *  - EN and PT pools both work.
 *
 * App showcases: flipbored and harness are full pages with real captures and
 * honest labels; docaf is a partial, honestly-labelled page; an unknown id
 * renders the 404 state. An axe scan covers the app pages at desktop and mobile.
 */
import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { APP_ROUTE } from './fixtures';

const PROJECT_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const AXE_SCRIPT = path.join(PROJECT_ROOT, 'node_modules', 'axe-core', 'axe.min.js');

type SloganEntry = { Slogan?: string; SloganPt?: string; text?: string; textPt?: string };
type SloganCatalog = Record<string, SloganEntry[]>;
type AppItem = { id: string; features?: unknown[]; workflows?: unknown[]; captures?: unknown[] };

/**
 * Reads and parses a JSON fixture relative to the project root.
 * @param {string} file - The project-relative JSON path.
 * @returns {*} The parsed JSON payload.
 */
function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, file), 'utf-8')) as T;
}

const SLOGANS = readJson<SloganCatalog>('src/assets/data/slogans.json');
const EN_COPY = readJson<Record<string, any>>('scripts/catalogs/site-copy-en.json');
const APPS = readJson<AppItem[]>('src/assets/data/apps.json');

/**
 * Looks up an application fixture by id, failing loudly when it is absent.
 * @param {string} id - The app id.
 * @returns {AppItem} The matching app fixture.
 */
function appById(id: string): AppItem {
  const app = APPS.find((item) => item.id === id);
  if (!app) throw new Error(`missing app fixture: ${id}`);
  return app;
}

/**
 * Builds the expected slogan pool for a scope and locale from the catalog.
 * @param {string|null} module - The module scope, or `null` for a generic page.
 * @param {'en'|'pt'} locale - The content locale.
 * @returns {string[]} The expected, non-empty slogan pool.
 */
function pool(module: string | null, locale: 'en' | 'pt'): string[] {
  const keys = module ? [module] : Object.keys(SLOGANS);
  const out: string[] = [];
  for (const key of keys) {
    for (const entry of SLOGANS[key] || []) {
      const text =
        locale === 'pt' ? entry.SloganPt || entry.textPt : entry.Slogan || entry.text;
      if (text) out.push(text);
    }
  }
  return out;
}

/**
 * Subscribes to a page's console errors and uncaught exceptions.
 * @param {Page} page - The Playwright page to watch.
 * @returns {string[]} A live array collecting the errors.
 */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  return errors;
}

/**
 * Navigates to a route in the given locale and waits for the shell and footer
 * slogan to render.
 * @param {Page} page - The Playwright page.
 * @param {string} route - The app-relative route.
 * @param {'en'|'pt'} locale - The content locale.
 * @returns {Promise<void>}
 */
async function open(page: Page, route: string, locale: 'en' | 'pt'): Promise<void> {
  const code = locale === 'pt' ? 'pt_pt' : 'en_us';
  await page.goto(APP_ROUTE(route, code), { waitUntil: 'load' });
  await page.waitForSelector('main#main', { state: 'attached' });
  await page.waitForSelector('.site-footer__slogan-text', { state: 'visible' });
  await expect(page.locator('.site-footer__slogan')).toHaveAttribute('lang', locale);
  await page.waitForTimeout(300);
}

/**
 * Reads the currently rendered footer slogan text.
 * @param {Page} page - The Playwright page.
 * @returns {Promise<string>} The trimmed slogan text.
 */
async function sloganText(page: Page): Promise<string> {
  return (await page.locator('.site-footer__slogan-text').innerText()).trim();
}

/**
 * Waits until the footer slogan differs from the previous value.
 * @param {Page} page - The Playwright page.
 * @param {string} previous - The previously observed slogan.
 * @returns {Promise<string>} The new slogan text.
 */
async function waitForSloganChange(page: Page, previous: string): Promise<string> {
  await expect
    .poll(async () => sloganText(page), { timeout: 10_000 })
    .not.toBe(previous);
  return sloganText(page);
}

/**
 * @description One axe-core rule result.
 * @interface AxeRuleResult
 */
interface AxeRuleResult {
  id: string;
  impact?: string | null;
  help: string;
  nodes: { target: string[] }[];
}

/**
 * @description The subset of an axe-core scan result the suite asserts on.
 * @interface AxeScanResult
 */
interface AxeScanResult {
  violations: AxeRuleResult[];
  passes: AxeRuleResult[];
  incomplete: AxeRuleResult[];
}

/**
 * Runs an axe-core WCAG 2.x scan against the current page.
 * @param {Page} page - The Playwright page.
 * @returns {Promise<AxeScanResult>} The axe scan result.
 */
async function scanAccessibility(page: Page): Promise<AxeScanResult> {
  await page.addScriptTag({ path: AXE_SCRIPT });
  return page.evaluate(async () => {
    const axe = (window as unknown as {
      axe: { run: (context: Document, options: Record<string, unknown>) => Promise<AxeScanResult> };
    }).axe;
    return axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
  });
}

/**
 * Computes the accessibility pass percentage of an axe scan.
 * @param {AxeScanResult} result - The axe scan result.
 * @returns {number} The rounded pass rate (100 when nothing was evaluated).
 */
function accessibilityScore(result: AxeScanResult): number {
  const evaluated = result.passes.length + result.violations.length;
  if (evaluated === 0) return 100;
  return Math.round((result.passes.length / evaluated) * 100);
}

/**
 * Formats the axe violations into a readable multi-line summary.
 * @param {AxeScanResult} result - The axe scan result.
 * @returns {string} One line per violation with its impacted targets.
 */
function describeViolations(result: AxeScanResult): string {
  return result.violations
    .map(
      (v) =>
        `${v.id} (${v.impact ?? 'unknown'}): ${v.help} -> ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(', ')}`
    )
    .join('\n');
}

test.beforeEach(async ({ page }) => {
  // Deterministic selection: with RNG pinned to 0 the first pick is the first
  // eligible slogan and each rotation picks the first non-previous alternative.
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
});

test.describe('rotating module-scoped footer slogan', () => {
  test('generic pages draw from any module and rotate without immediate repeats', async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, 'apps', 'en');
    const generic = pool(null, 'en');
    const first = await sloganText(page);
    expect(generic).toContain(first);
    // The generic pool spans modules (not one module's catalog).
    expect(generic).toContain((SLOGANS.core || [])[0].Slogan);
    expect(generic).toContain((SLOGANS.utils || [])[0].Slogan);

    await page.locator('.site-footer a[href="/news"]').first().click();
    await page.waitForURL('**/news**');
    const second = await waitForSloganChange(page, first);
    expect(generic).toContain(second);

    await page.locator('.site-footer a[href="/community"]').first().click();
    await page.waitForURL('**/community**');
    const third = await waitForSloganChange(page, second);
    expect(generic).toContain(third);
    expect(errors).toEqual([]);
  });

  test('module pages draw only from that module', async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, 'modules/core', 'en');
    const corePool = pool('core', 'en');
    const otherPool = new Set(pool('utils', 'en'));
    const coreSlogan = await sloganText(page);
    expect(corePool).toContain(coreSlogan);
    expect(otherPool.has(coreSlogan)).toBe(false);

    await open(page, 'modules/for-angular', 'en');
    const angularSlogan = await sloganText(page);
    expect(pool('for-angular', 'en')).toContain(angularSlogan);
    expect(corePool).not.toContain(angularSlogan);

    await open(page, 'integrations', 'en');
    const integrationsSlogan = await sloganText(page);
    expect(pool('integrations', 'en')).toContain(integrationsSlogan);

    expect(errors).toEqual([]);
  });

  test('navigation rotates the slogan and re-derives the scope', async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, 'modules/core', 'en');
    const corePool = pool('core', 'en');
    const genericPool = pool(null, 'en');
    const onCore = await sloganText(page);
    expect(corePool).toContain(onCore);

    // Footer "Modules" is a generic route: the slogan must rotate and leave the core pool.
    await page.locator('.site-footer a[href="/modules"]').first().click();
    await page.waitForURL('**/modules');
    const generic = await waitForSloganChange(page, onCore);
    expect(genericPool).toContain(generic);

    // Navigate back into the core module through the module grid: scope returns to core.
    await page.waitForSelector('.module-card a[href="/modules/core"]');
    await page.locator('.module-card a[href="/modules/core"]').first().click();
    await page.waitForURL('**/modules/core');
    const backOnCore = await waitForSloganChange(page, generic);
    expect(corePool).toContain(backOnCore);

    expect(errors).toEqual([]);
  });

  test('EN and PT pools both work', async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, 'apps', 'pt');
    const ptSlogan = await sloganText(page);
    const genericPt = pool(null, 'pt');
    expect(genericPt).toContain(ptSlogan);
    // PT generic pool is a real PT pool (no English fallback entries).
    expect(genericPt).toContain((SLOGANS.core || [])[0].SloganPt);

    await open(page, 'modules/core', 'pt');
    const corePt = await sloganText(page);
    expect(pool('core', 'pt')).toContain(corePt);
    expect(corePt).not.toBe(ptSlogan);

    expect(errors).toEqual([]);
  });
});

test.describe('application showcase pages', () => {
  test('/apps links to each full showcase page', async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, 'apps', 'en');
    await expect(page.locator('.apps-card')).toHaveCount(APPS.length);
    for (const app of APPS) {
      await expect(page.locator(`.apps-card a[href="/apps/${app.id}"]`).first()).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  for (const id of ['flipbored', 'harness']) {
    test(`/apps/${id} is a full showcase with real captures and honest labels`, async ({ page }) => {
      const errors = collectErrors(page);
      const app = appById(id);
      await page.goto(APP_ROUTE(`apps/${id}`, 'en_us'), { waitUntil: 'load' });
      await page.waitForSelector('main#main', { state: 'attached' });
      await page.waitForSelector('.app-feature', { state: 'attached' });
      await expect(page.locator('h1').first()).toHaveText(app.id);
      await expect(page.locator('.app-feature')).toHaveCount((app.features || []).length);
      await expect(page.locator('.app-flow')).toHaveCount((app.workflows || []).length);
      await expect(page.locator('.app-capture')).toHaveCount((app.captures || []).length);
      await expect(page.locator('.app-capture img')).toHaveCount((app.captures || []).length);

      // Every capture renders the real, manifested asset. The gallery uses
      // lazy loading, so scroll it into view and wait for the images to decode.
      await page.locator('#captures').scrollIntoViewIfNeeded();
      await expect
        .poll(
          async () =>
            page.evaluate(
              () =>
                Array.from(document.querySelectorAll<HTMLImageElement>('.app-capture img')).filter(
                  (img) => !img.complete || img.naturalWidth === 0
                ).length
            ),
          { timeout: 15_000 }
        )
        .toBe(0);
      const broken = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLImageElement>('.app-capture img'))
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.src)
      );
      expect(broken).toEqual([]);

      // Honest evidence labels are rendered, not hidden.
      await expect(page.locator('.app-badge').first()).toBeVisible();
      await expect(page.locator('.app-evidence')).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test('/apps/docaf is handled honestly as a partial showcase', async ({ page }) => {
    const errors = collectErrors(page);
    const app = appById('docaf');
    await open(page, 'apps/docaf', 'en');
    await expect(page.locator('h1').first()).toHaveText(app.id);
    await expect(page.locator('.app-capture')).toHaveCount((app.captures || []).length);
    await expect(page.locator('.app-badge.badge--partial').first()).toBeVisible();
    await expect(page.locator('.app-evidence-note')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('an unknown app id renders the 404 state', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(APP_ROUTE('apps/not-a-real-app', 'en_us'), { waitUntil: 'load' });
    await page.waitForSelector('main#main', { state: 'attached' });
    await page.waitForSelector('h1');
    await expect(page.locator('h1').first()).toHaveText(EN_COPY.not_found.title);
    expect(errors).toEqual([]);
  });

  for (const id of ['flipbored', 'harness']) {
    test(`/apps/${id} passes an axe scan at desktop and mobile`, async ({ page }) => {
      for (const viewport of [
        { width: 1280, height: 800, label: 'desktop' },
        { width: 390, height: 844, label: 'mobile' },
      ]) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(APP_ROUTE(`apps/${id}`, 'en_us'), { waitUntil: 'load' });
        await page.waitForSelector('.app-feature', { state: 'attached' });
        await page.waitForTimeout(500);
        const result = await scanAccessibility(page);
        expect(
          result.violations,
          `${viewport.label} axe violations:\n${describeViolations(result)}`
        ).toEqual([]);
        const score = accessibilityScore(result);
        console.log(
          `[a11y] /apps/${id} ${viewport.label}: ${result.violations.length} violations, ${result.passes.length} rule passes, score ${score}%`
        );
        expect(score).toBeGreaterThanOrEqual(95);
      }
    });
  }
});
