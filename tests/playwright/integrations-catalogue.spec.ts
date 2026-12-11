/**
 * E2E + accessibility suite for the rev-5 dedicated integrations catalogue
 * (`/integrations`), delivered on SAA-3548.
 *
 * Covers the grounded catalogue at the pinned source revision: the full
 * structure (81 integration subsections across 13 categories plus the 44-row
 * gap register), the unique in-page jump anchors, EN/PT copy switching, the
 * `/modules/integrations` alias redirect, the modules-grid entry point and an
 * axe accessibility scan (0 violations, rule-pass rate in the 95-100 range).
 *
 * The app is served from the production `www` build by `serve.mjs` (the
 * project's existing Playwright `webServer`), so these assertions run against
 * the same artifact the Pages deployment ships.
 */
import { test, expect, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { APP_ROUTE } from './fixtures';

const PROJECT_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const AXE_SCRIPT = path.join(
  PROJECT_ROOT,
  'node_modules',
  'axe-core',
  'axe.min.js',
);

/** The pinned catalogue shape from `src/assets/data/integrations.json`. */
const EXPECTED = {
  integrations: 81,
  categories: 13,
  gaps: 44,
  commit: '583c217',
} as const;

/**
 * Collect every console error and uncaught page error emitted while a test
 * navigates and settles, so a clean-console assertion can be made at the end.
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
 * Open `/integrations` for a locale and wait until the full catalogue has
 * rendered. Fails fast on the concrete counts so a structural regression points
 * at the exact expected section.
 */
async function openCatalogue(page: Page, locale: string): Promise<void> {
  await page.goto(APP_ROUTE('integrations', locale), { waitUntil: 'load' });
  await page.waitForSelector('app-integrations-page', { state: 'attached' });
  await expect(page.locator('article[id^="int-"]')).toHaveCount(
    EXPECTED.integrations,
  );
  await expect(page.locator('section[id^="cat-"]')).toHaveCount(
    EXPECTED.categories,
  );
  await expect(page.locator('.gap-item')).toHaveCount(EXPECTED.gaps);
}

/**
 * Switch the rev-5 site nav's EN/PT language toggle in place. The nav renders
 * two language buttons (`.site-nav__locale button`) rather than a dropdown, so
 * this targets the visible EN or PT button instead of the shared fixture's
 * older `.site-nav__locale-button` dropdown helper.
 */
async function switchLanguage(page: Page, label: 'EN' | 'PT'): Promise<void> {
  await page
    .locator('.site-nav__locale button')
    .filter({ hasText: label })
    .first()
    .click();
}

interface AxeRuleResult {
  id: string;
  impact?: string | null;
  help: string;
  nodes: { target: string[] }[];
}

interface AxeScanResult {
  violations: AxeRuleResult[];
  passes: AxeRuleResult[];
  incomplete: AxeRuleResult[];
}

/**
 * Run an axe-core scan over the current document. `axe-core` is resolved from
 * the project's installed tooling and injected into the page (the project does
 * not depend on `@axe-core/playwright`, so a token-based package is avoided).
 */
async function scanAccessibility(page: Page): Promise<AxeScanResult> {
  await page.addScriptTag({ path: AXE_SCRIPT });
  return page.evaluate(async () => {
    const axe = (window as unknown as {
      axe: {
        run: (
          context: Document,
          options: Record<string, unknown>,
        ) => Promise<AxeScanResult>;
      };
    }).axe;
    return axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      },
    });
  });
}

/** Rule-pass rate over all rules axe actually evaluated (passes + violations). */
function accessibilityScore(result: AxeScanResult): number {
  const evaluated = result.passes.length + result.violations.length;
  if (evaluated === 0) return 100;
  return Math.round((result.passes.length / evaluated) * 100);
}

/**
 * Format violations into a readable failure message (rule id, impact, help and
 * the first few offending targets) so a defect report is actionable.
 */
function describeViolations(result: AxeScanResult): string {
  return result.violations
    .map(
      (v) =>
        `${v.id} (${v.impact ?? 'unknown'}): ${v.help} -> ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(', ')}`,
    )
    .join('\n');
}

test.describe('integrations catalogue (/integrations)', () => {
  test('renders the full grounded catalogue with no console or page errors', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await openCatalogue(page, 'en_us');

    // Header: the localized page title and the catalogue tally chips.
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Every @decaf-ts/integrations entrypoint',
      }),
    ).toBeVisible();
    await expect(page.getByText('81 integrations', { exact: true })).toBeVisible();
    await expect(page.getByText('13 categories', { exact: true })).toBeVisible();
    await expect(
      page.getByText(`Source revision ${EXPECTED.commit}`, { exact: true }),
    ).toBeVisible();

    // Every subsection is one same-depth article with a name, import path,
    // description, key APIs, a grounded code example and both pinned links.
    const articles = page.locator('article[id^="int-"]');
    await expect(articles.locator('h3.api-item__name')).toHaveCount(
      EXPECTED.integrations,
    );
    await expect(articles.locator('.api-item__path').first()).toBeVisible();
    await expect(articles.locator('.api-item__desc')).toHaveCount(
      EXPECTED.integrations,
    );
    await expect(articles.locator('.api-chip')).not.toHaveCount(0);
    await expect(articles.locator('app-code-block')).toHaveCount(
      EXPECTED.integrations,
    );
    await expect(
      articles.locator(
        `a[href*="github.com/decaf-ts/integrations/tree/${EXPECTED.commit}/"]`,
      ),
    ).toHaveCount(EXPECTED.integrations);
    await expect(
      articles.locator(
        `a[href*="github.com/decaf-ts/integrations/blob/${EXPECTED.commit}/"]`,
      ),
    ).toHaveCount(EXPECTED.integrations);

    // Descriptions, key-API chips and import paths are non-empty for every row.
    const rowAudit = await articles.evaluateAll((nodes) => {
      const failures: string[] = [];
      for (const node of nodes) {
        const id = node.getAttribute('id');
        const name = node.querySelector('h3.api-item__name')?.textContent?.trim();
        const importPath = Array.from(
          node.querySelectorAll('.api-item__path'),
        )
          .map((el) => el.textContent?.trim() ?? '')
          .join(' ');
        const desc = node.querySelector('.api-item__desc')?.textContent?.trim();
        const whatDoes = node.querySelector('.what-does p')?.textContent?.trim();
        if (!name) failures.push(`${id}: missing h3 name`);
        if (
          !importPath ||
          (importPath !== '@decaf-ts/integrations' &&
            !importPath.startsWith('@decaf-ts/integrations/'))
        )
          failures.push(`${id}: missing import path`);
        if (!desc) failures.push(`${id}: missing description`);
        if (!whatDoes) failures.push(`${id}: missing "what this does"`);
      }
      return failures;
    });
    expect(rowAudit).toEqual([]);

    // The gap register rows each carry a name and a localized reason.
    const gapAudit = await page.locator('.gap-item').evaluateAll((nodes) =>
      nodes.map((node) => ({
        name: node.querySelector('.gap-item__name')?.textContent?.trim() ?? '',
        reason: node.querySelector('.api-item__desc')?.textContent?.trim() ?? '',
        subpath: node.querySelector('.api-source')?.textContent?.trim() ?? '',
      })),
    );
    expect(gapAudit).toHaveLength(EXPECTED.gaps);
    expect(gapAudit.filter((g) => !g.name || !g.reason || !g.subpath)).toEqual(
      [],
    );

    expect(errors).toEqual([]);
  });

  test('renders 81 unique in-page jump anchors that each resolve exactly once', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openCatalogue(page, 'en_us');

    const anchorAudit = await page.evaluate(() => {
      const intLinks = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('a[href^="#int-"]'),
      );
      const intHrefs = intLinks.map((a) => a.getAttribute('href') ?? '');
      const uniqueIntHrefs = Array.from(new Set(intHrefs));

      const catLinks = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('a[href^="#cat-"]'),
      );
      const catHrefs = catLinks.map((a) => a.getAttribute('href') ?? '');
      const uniqueCatHrefs = Array.from(new Set(catHrefs));

      const resolve = (hrefs: string[]) =>
        hrefs.map((href) => {
          const id = href.slice(1);
          return {
            href,
            targets: document.querySelectorAll(`[id="${id}"]`).length,
          };
        });

      return {
        intLinkCount: intLinks.length,
        uniqueIntHrefs,
        catLinkCount: catLinks.length,
        uniqueCatHrefs,
        intTargets: resolve(uniqueIntHrefs),
        catTargets: resolve(uniqueCatHrefs),
      };
    });

    expect(anchorAudit.intLinkCount).toBe(EXPECTED.integrations);
    expect(anchorAudit.uniqueIntHrefs).toHaveLength(EXPECTED.integrations);
    expect(
      anchorAudit.intTargets.filter((t) => t.targets !== 1),
    ).toEqual([]);

    expect(anchorAudit.catLinkCount).toBe(EXPECTED.categories);
    expect(anchorAudit.uniqueCatHrefs).toHaveLength(EXPECTED.categories);
    expect(
      anchorAudit.catTargets.filter((t) => t.targets !== 1),
    ).toEqual([]);
  });

  test('localizes catalogue copy between EN and PT while identifiers stay unchanged', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);

    await openCatalogue(page, 'en_us');
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Every @decaf-ts/integrations entrypoint',
      }),
    ).toBeVisible();
    await expect(page.getByText('What this does').first()).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Grounding gap register' }),
    ).toBeVisible();
    const firstDescEn = page.locator('article[id^="int-"] .api-item__desc').first();
    await expect(firstDescEn).toContainText('Umbrella entry');
    const githubEn = await page
      .locator('article[id^="int-"] a[href*="github.com/decaf-ts/integrations"]')
      .first()
      .getAttribute('href');
    expect(githubEn).toContain(`/tree/${EXPECTED.commit}/`);
    await expect(
      page.locator('.api-item__path').first(),
    ).toContainText('@decaf-ts/integrations/');

    await openCatalogue(page, 'pt_br');
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Todos os entrypoints de @decaf-ts/integrations',
      }),
    ).toBeVisible();
    await expect(page.getByText('O que isto faz').first()).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: 'Registo de lacunas de fundamentação',
      }),
    ).toBeVisible();
    const firstDescPt = page.locator('article[id^="int-"] .api-item__desc').first();
    await expect(firstDescPt).toContainText('Entrada agregada');
    await expect(firstDescPt).not.toContainText('Umbrella entry');
    const githubPt = await page
      .locator('article[id^="int-"] a[href*="github.com/decaf-ts/integrations"]')
      .first()
      .getAttribute('href');
    expect(githubPt).toBe(githubEn);
    await expect(
      page.locator('.api-item__path').first(),
    ).toContainText('@decaf-ts/integrations/');
    await expect(page.getByText('81 integrações', { exact: true })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('switches catalogue copy in place through the nav locale menu', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await openCatalogue(page, 'en_us');
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Every @decaf-ts/integrations entrypoint',
      }),
    ).toBeVisible();

    await switchLanguage(page, 'PT');

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Todos os entrypoints de @decaf-ts/integrations',
      }),
    ).toBeVisible();
    await expect(
      page.locator('article[id^="int-"] .api-item__desc').first(),
    ).toContainText('Entrada agregada');
    await expect(page.locator('.gap-item')).toHaveCount(EXPECTED.gaps);
    expect(errors).toEqual([]);
  });

  test('redirects /modules/integrations to the dedicated /integrations route', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await page.goto(APP_ROUTE('modules/integrations', 'en_us'), {
      waitUntil: 'load',
    });
    await page.waitForURL(/\/integrations(\?|$)/);
    await expect(page).toHaveURL(/\/integrations(\?|$)/);
    await expect(page.locator('article[id^="int-"]')).toHaveCount(
      EXPECTED.integrations,
    );
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Every @decaf-ts/integrations entrypoint',
      }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('modules grid links the integrations card to the catalogue', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await page.goto(APP_ROUTE('modules', 'en_us'), { waitUntil: 'load' });
    await page.waitForSelector('.module-card', { state: 'attached' });

    const exploreLink = page
      .locator('.module-card__links a')
      .filter({ hasText: 'Explore all integrations' });
    await expect(exploreLink).toHaveCount(1);
    const href = await exploreLink.getAttribute('href');
    expect(href).toBe('/integrations');

    await exploreLink.click();
    await page.waitForURL(/\/integrations(\?|$)/);
    await expect(page.locator('article[id^="int-"]')).toHaveCount(
      EXPECTED.integrations,
    );
    expect(errors).toEqual([]);
  });

  test('passes an axe accessibility scan at desktop and mobile (0 violations, 95-100)', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = collectErrors(page);

    await openCatalogue(page, 'en_us');
    const desktop = await scanAccessibility(page);
    expect(
      desktop.violations,
      `desktop axe violations:\n${describeViolations(desktop)}`,
    ).toEqual([]);
    const desktopScore = accessibilityScore(desktop);
    expect(desktopScore).toBeGreaterThanOrEqual(95);
    expect(desktopScore).toBeLessThanOrEqual(100);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    // Responsive check: no horizontal overflow at the mobile breakpoint.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, 'mobile horizontal overflow (px)').toBeLessThanOrEqual(1);

    const mobile = await scanAccessibility(page);
    expect(
      mobile.violations,
      `mobile axe violations:\n${describeViolations(mobile)}`,
    ).toEqual([]);
    const mobileScore = accessibilityScore(mobile);
    expect(mobileScore).toBeGreaterThanOrEqual(95);
    expect(mobileScore).toBeLessThanOrEqual(100);

    console.log(
      `[a11y] desktop: ${desktop.violations.length} violations, ` +
        `${desktop.passes.length} rule passes, score ${desktopScore}% ` +
        `(${desktop.incomplete.length} incomplete)`,
    );
    console.log(
      `[a11y] mobile: ${mobile.violations.length} violations, ` +
        `${mobile.passes.length} rule passes, score ${mobileScore}% ` +
        `(${mobile.incomplete.length} incomplete)`,
    );

    expect(errors).toEqual([]);
  });
});
