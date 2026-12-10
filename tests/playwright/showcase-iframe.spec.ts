/**
 * Regression: the Showcase live demos must actually mount.
 *
 * Defect D1 (SAA-3504): the template bound `[attr.sandbox]` and
 * `[attr.referrerpolicy]` on the `<iframe>`, which trips Angular's
 * `RuntimeError NG0910` iframe security check. Angular removes the iframe and
 * `load()` had already flipped `loaded[id] = true`, so the static fallback was
 * gone and the demo shell rendered blank.
 *
 * This spec stubs both external demo documents (so it is network-independent),
 * clicks every "Load live demo" button in EN and PT, and asserts each iframe
 * mounts with a non-empty title and the registry contract's sandbox /
 * referrerpolicy values, with zero console and page errors.
 */
import { test, expect, type Page } from '@playwright/test';
import { APP_ROUTE, installAppFontRoutes } from './fixtures';

const DEMO_ORIGIN_GLOBS = [
  'https://decaf-ts.github.io/for-angular/**',
  'https://decaf-ts.github.io/ui-decorators/**',
];

const DEMO_FIXTURE_HTML = [
  '<!doctype html>',
  '<html lang="en">',
  '<head><meta charset="utf-8" /><title>stubbed demo</title></head>',
  '<body><main><h1>Stubbed live demo</h1></main></body>',
  '</html>',
].join('');

const SANDBOX = 'allow-scripts allow-popups allow-forms';
const REFERRER_POLICY = 'no-referrer-when-downgrade';

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${String(err)}`));
  return errors;
}

async function stubDemoDocuments(page: Page): Promise<void> {
  for (const glob of DEMO_ORIGIN_GLOBS) {
    await page.route(glob, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: DEMO_FIXTURE_HTML,
      }),
    );
  }
}

for (const locale of [
  { code: 'en_us', label: 'Load live demo' },
  { code: 'pt_br', label: 'Carregar demonstração' },
]) {
  test.describe(`showcase live demos (${locale.code})`, () => {
    test('every Load button mounts a sandboxed iframe with no errors', async ({ page }) => {
      test.setTimeout(60_000);
      const errors = collectErrors(page);
      await installAppFontRoutes(page);
      await stubDemoDocuments(page);

      await page.goto(APP_ROUTE('showcase', locale.code), { waitUntil: 'load' });
      await page.waitForSelector('.demo-fallback button', { state: 'visible' });

      const loaders = page.locator('.demo-fallback button');
      const total = await loaders.count();
      expect(total, 'one Load button per registry demo').toBe(2);
      await expect(loaders.first()).toHaveText(locale.label);

      for (let index = total - 1; index >= 0; index--) {
        await loaders.nth(index).click();
      }
      await expect(loaders).toHaveCount(0);

      expect(errors, `errors after clicking Load:\n${errors.join('\n')}`).toEqual([]);

      const frames = page.locator('.demo-shell iframe');
      await expect(frames).toHaveCount(total);

      for (let index = 0; index < total; index++) {
        const frame = frames.nth(index);
        await expect(frame).toHaveAttribute('title', /\S+/);
        await expect(frame).toHaveAttribute('sandbox', SANDBOX);
        await expect(frame).toHaveAttribute('referrerpolicy', REFERRER_POLICY);
        expect(await frame.getAttribute('src')).toMatch(
          /^https:\/\/decaf-ts\.github\.io\//,
        );
      }

      expect(errors, `errors after mounting demos:\n${errors.join('\n')}`).toEqual([]);
    });
  });
}

test('showcase restores the static fallback when an embed never loads', async ({ page }) => {
  test.setTimeout(60_000);
  await installAppFontRoutes(page);
  await page.route('https://decaf-ts.github.io/**', (route) => route.abort('failed'));

  await page.goto(APP_ROUTE('showcase', 'en_us'), { waitUntil: 'load' });
  await page.waitForSelector('.demo-fallback button', { state: 'visible' });

  await page.clock.install();
  await page.locator('.demo-fallback button').first().click();
  await page.clock.fastForward(21_000);

  await expect(page.locator('.demo-shell iframe')).toHaveCount(0);
  await expect(page.locator('.demo-fallback')).toHaveCount(2);
  await expect(page.locator('.demo-fallback [role="status"]')).toHaveText(
    'The live demo could not load. Showing the static preview instead.',
  );
});

test('showcase fails closed when a demo src is not on the allowlist', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = collectErrors(page);
  await installAppFontRoutes(page);

  const attackerUrl = 'https://evil.example/';
  const hostileRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().startsWith(attackerUrl)) hostileRequests.push(request.url());
  });

  await page.route('**/assets/data/demo-registry.json', async (route) => {
    const response = await route.fetch();
    const registry = await response.json();
    registry.iframes[0].src = attackerUrl;
    registry.iframes[0].openUrl = attackerUrl;
    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(registry),
    });
  });

  await page.goto(APP_ROUTE('showcase', 'en_us'), { waitUntil: 'load' });
  await page.waitForSelector('.demo-fallback button', { state: 'visible' });

  const loaders = page.locator('.demo-fallback button');
  await expect(loaders).toHaveCount(2);
  await loaders.first().click();

  // The non-allowlisted src must never mount an iframe.
  await expect(page.locator('.demo-shell iframe')).toHaveCount(0);
  await expect(page.locator('.demo-fallback')).toHaveCount(2);

  // ...and the static preview stays with the embed-failed status.
  const firstFallback = page.locator('.demo-fallback').first();
  await expect(firstFallback.locator('[role="status"]')).toHaveText(
    'The live demo could not load. Showing the static preview instead.',
  );

  // The non-allowlisted openUrl must never render a link.
  await expect(firstFallback.locator('a[href*="evil.example"]')).toHaveCount(0);

  expect(hostileRequests, 'no request should reach a non-allowlisted host').toEqual([]);
  expect(errors, `errors:\n${errors.join('\n')}`).toEqual([]);
});
