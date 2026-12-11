/**
 * Rev-5 E2E route + locale smoke suite for the built app.
 *
 * The rev-4 redesign replaced the round-2 `app-site-page` architecture with
 * standalone routed page components and a persistent `app-site-footer`, so this
 * suite targets that shell directly: every routed page renders a main landmark
 * and an h1 with no console/page errors, the four locales resolve their own
 * copy, and the `/modules/integrations` alias redirects to `/integrations`.
 *
 * The rotating-slogan and app-showcase proof lives in `apps-slogans.spec.ts`.
 */
import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { APP_ROUTE } from './fixtures';

const PROJECT_ROOT = fileURLToPath(new URL('../../', import.meta.url));

type Catalog = Record<string, any>;

/**
 * Reads and parses a JSON catalog relative to the project root.
 * @param {string} file - The project-relative JSON path.
 * @returns {Catalog} The parsed catalog payload.
 */
function readCatalog(file: string): Catalog {
  return JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, file), 'utf-8'));
}

const EN = readCatalog('scripts/catalogs/site-copy-en.json');
const PT = readCatalog('scripts/catalogs/site-copy-pt.json');
const MODULES: { name: string; title: Catalog }[] = readCatalog('src/assets/data/modules.json');
const INTEGRATIONS = readCatalog('src/assets/data/integrations.json');

const LOCALES = [
  { code: 'en_us', catalog: EN },
  { code: 'en_en', catalog: EN },
  { code: 'pt_br', catalog: PT },
  { code: 'pt_pt', catalog: PT },
] as const;

/** Routed pages exercised in EN. */
const ROUTES = [
  '',
  'features',
  'modules',
  'modules/core',
  'modules/for-angular',
  'modules/for-express',
  'integrations',
  'plugins',
  'documentation',
  'showcase',
  'apps',
  'apps/flipbored',
  'apps/harness',
  'apps/docaf',
  'user-stories',
  'license',
  'enterprise',
  'news',
  'community',
  'faq',
];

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
 * Waits for the persistent site shell (nav, footer, main landmark, h1) to mount.
 * @param {Page} page - The Playwright page.
 * @returns {Promise<void>}
 */
async function waitForShell(page: Page): Promise<void> {
  await page.waitForSelector('main#main', { state: 'attached' });
  await page.waitForSelector('.site-nav', { state: 'attached' });
  await page.waitForSelector('.site-footer', { state: 'attached' });
  await page.waitForSelector('h1', { state: 'visible' });
  await page.waitForTimeout(500);
}

/**
 * Clicks the locale toggle for the requested language and waits for re-render.
 * @param {Page} page - The Playwright page.
 * @param {'EN'|'PT'} label - The locale button label to click.
 * @returns {Promise<void>}
 */
async function switchLanguage(page: Page, label: 'EN' | 'PT'): Promise<void> {
  await page
    .locator('.site-nav__locale button')
    .filter({ hasText: label })
    .first()
    .click();
  await page.waitForTimeout(600);
}

/**
 * Resolves the English display title of a module from the roster fixture.
 * @param {string} name - The module name.
 * @returns {string} The English title, falling back to the name.
 */
function moduleTitle(name: string): string {
  return MODULES.find((mod) => mod.name === name)?.title?.en || name;
}

test.describe('rev-5 route smoke', () => {
  for (const route of ROUTES) {
    test(`/${route} renders the shell, an h1 and no runtime errors`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto(APP_ROUTE(route, 'en_us'), { waitUntil: 'load' });
      await waitForShell(page);
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('.site-footer')).toHaveCount(1);
      expect(errors).toEqual([]);
    });
  }

  test('/modules/core shows the grounded module title', async ({ page }) => {
    await page.goto(APP_ROUTE('modules/core', 'en_us'), { waitUntil: 'load' });
    await waitForShell(page);
    await expect(page.locator('h1').first()).toHaveText(moduleTitle('core'));
  });

  test('/modules/integrations redirects to /integrations', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(APP_ROUTE('modules/integrations', 'en_us'), { waitUntil: 'load' });
    await waitForShell(page);
    expect(page.url()).toContain('/integrations');
    await expect(page.locator('h1').first()).toHaveText(EN.integrations.title);
    await expect(page.locator('article[id^="int-"]')).toHaveCount(INTEGRATIONS.integrations.length);
    expect(errors).toEqual([]);
  });

  test('an unknown route renders the not-found page', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(APP_ROUTE('this-route-does-not-exist', 'en_us'), { waitUntil: 'load' });
    await waitForShell(page);
    await expect(page.locator('h1').first()).toHaveText(EN.not_found.title);
    expect(errors).toEqual([]);
  });
});

test.describe('rev-5 locales', () => {
  for (const locale of LOCALES) {
    test(`${locale.code} renders localized home and apps copy`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto(APP_ROUTE('', locale.code), { waitUntil: 'load' });
      await waitForShell(page);
      await expect(page.locator('h1').first()).toHaveText(locale.catalog.hero.title);

      await page.goto(APP_ROUTE('apps', locale.code), { waitUntil: 'load' });
      await waitForShell(page);
      await expect(page.locator('h1').first()).toHaveText(locale.catalog.apps.title);
      expect(errors).toEqual([]);
    });
  }

  test('the nav language toggle switches copy in place', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(APP_ROUTE('apps', 'en_us'), { waitUntil: 'load' });
    await waitForShell(page);
    await expect(page.locator('h1').first()).toHaveText(EN.apps.title);
    await switchLanguage(page, 'PT');
    await expect(page.locator('h1').first()).toHaveText(PT.apps.title);
    await switchLanguage(page, 'EN');
    await expect(page.locator('h1').first()).toHaveText(EN.apps.title);
    expect(errors).toEqual([]);
  });
});

/** Viewport that reproduced the SAA-3559 mobile horizontal-overflow defect. */
const MOBILE_VIEWPORT = { width: 390, height: 844 };

/**
 * Navigates to a route at the current viewport and reports its horizontal
 * overflow metrics. Used by the mobile regression checks below.
 * @param {Page} page - The Playwright page.
 * @param {string} routePath - The route path relative to the app root.
 * @param {string} locale - The locale code appended as `?lang=`.
 * @returns {Promise<{scrollWidth:number, innerWidth:number}>} The measured widths.
 */
async function measureHorizontalOverflow(
  page: Page,
  routePath: string,
  locale: string,
): Promise<{ scrollWidth: number; innerWidth: number }> {
  await page.goto(APP_ROUTE(routePath, locale), { waitUntil: 'load' });
  await waitForShell(page);
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
}

/**
 * Regression guard for the SAA-3559 defect: at 390x844 the
 * `/modules/core?lang=en_us` `#exports` subsection for
 * `Migrations/SemverMigrationVersioning` pushed the document `scrollWidth`
 * past the viewport because the long token never wrapped. Every routed module
 * page must stay within the viewport, in both EN and PT.
 */
test.describe('rev-5 mobile horizontal overflow (390x844)', () => {
  for (const locale of ['en_us', 'pt_br'] as const) {
    test(`every module route fits the ${locale} viewport without horizontal overflow`, async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE_VIEWPORT);
      const overflows: string[] = [];
      for (const mod of MODULES) {
        const routePath = `modules/${mod.name}`;
        const { scrollWidth, innerWidth } = await measureHorizontalOverflow(
          page,
          routePath,
          locale,
        );
        if (scrollWidth > innerWidth + 1) {
          overflows.push(
            `${routePath}: documentElement.scrollWidth=${scrollWidth} > window.innerWidth=${innerWidth}`,
          );
        }
      }
      expect(
        overflows,
        `Horizontal overflow at 390x844 (${locale}):\n${overflows.join('\n')}`,
      ).toEqual([]);
    });

    test(`/modules/core Migrations/SemverMigrationVersioning export fits the ${locale} viewport`, async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE_VIEWPORT);
      await page.goto(APP_ROUTE('modules/core', locale), { waitUntil: 'load' });
      await waitForShell(page);

      const target = page.locator('#export-migrations-SemverMigrationVersioning');
      await expect(target).toHaveCount(1);
      await expect(target.locator('h3.api-item__name')).toBeVisible();
      await expect(target.locator('p.api-item__path')).toBeVisible();

      const metrics = await target.evaluate((el) => {
        const article = el.getBoundingClientRect();
        const name = el.querySelector('h3.api-item__name')?.getBoundingClientRect();
        const path = el.querySelector('p.api-item__path')?.getBoundingClientRect();
        return {
          innerWidth: window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          articleRight: article.right,
          nameRight: name ? name.right : null,
          pathRight: path ? path.right : null,
        };
      });

      const detail = `/modules/core SemverMigrationVersioning (${locale}) ${JSON.stringify(
        metrics,
      )}`;
      expect(metrics.scrollWidth, detail).toBeLessThanOrEqual(metrics.innerWidth + 1);
      expect(metrics.articleRight, detail).toBeLessThanOrEqual(metrics.innerWidth + 1);
      expect(metrics.nameRight, detail).toBeLessThanOrEqual(metrics.innerWidth + 1);
      expect(metrics.pathRight, detail).toBeLessThanOrEqual(metrics.innerWidth + 1);
    });
  }
});
