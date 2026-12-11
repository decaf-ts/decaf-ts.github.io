### Getting Started

#### Prerequisites

- Node.js `>=20.0.0` and npm `>=10.0.0`, matching the `engines` field in `package.json`.
- To build or develop from source: a checkout of the `decaf-ts` umbrella workspace with this repository at `./web-page`, the sibling modules installed, and workspace dependencies installed. The data collectors read the umbrella `.gitmodules`, `node_modules/@decaf-ts`, the sibling module source trees and the sibling `@decaf-ts/integrations` package to build the roster and the grounded API data.
- To build the Pages bundle alone: a standalone checkout of this repository is enough. When the sibling collector inputs are absent, `collect:data` preserves the committed roster assets and the other collectors keep the existing generated assets instead of regenerating them, so the build ships the last committed roster and grounded content.

```bash
npm install
npm start
```

`npm start` clears the Angular cache and serves the development configuration on `http://localhost:8111`.

### Scripts

| Script | What it does |
| --- | --- |
| `npm start` | Clears `.angular` and runs the Angular dev server on `localhost:8111` (`development` configuration). |
| `npm run build:app` | Development Angular build; runs the `prebuild:app` hook first. |
| `npm run build:app:prod` | Production Angular build into `www/`; runs the `prebuild:app:prod` hook first. |
| `npm run build:gh:pages` | Production build for GitHub Pages with base href `${BASE_HREF:-/web-page/}`, then copies `www/index.html` to `www/404.html` so client-side routes survive a direct hit; runs the `prebuild:gh:pages` hook first. |
| `npm run check:content` | Runs the content gates: `check:i18n` followed by `check:screenshots`. |
| `npm run check:i18n` | Enforces 394-key parity between the EN/PT catalogues and the four shipped locale files, and rejects empty or placeholder strings. |
| `npm run check:screenshots` | Enforces screenshot provenance across the manifest: the entry count matches `counts.total`, every entry carries status, provenance fields and `sha256`; no unmanifested image and no unmanifested `assets/brand/app/` reference. |
| `npm run collect:data` | Regenerates `slogans.json` (with the authored `SloganPt` lines), `module-versions.json`, `modules.json`, `modules.auto.json`, `news.json` and `news-copy.json` from the installed `@decaf-ts` packages, the umbrella `.gitmodules` roster and public GitHub releases. In a standalone checkout with no umbrella `.gitmodules` (the GitHub Pages build) it logs a fallback line and preserves the committed roster assets unchanged. |
| `npm run collect:integrations` | Regenerates `integrations.json`, the grounded `@decaf-ts/integrations` catalogue, from the sibling package source at a pinned HEAD commit. |
| `npm run collect:module-apis` | Regenerates `module-apis.json` and `gap-register.json` from the sibling module source at HEAD. Run explicitly when module source changes; not part of the `prebuild:*` chain. |
| `npm run test:e2e` | Playwright end-to-end suite (`e2e.spec.ts` and `apps-slogans.spec.ts`). |
| `npm run test:e2e:showcase` | Playwright regression: every "Load live demo" button mounts a sandboxed iframe in EN and PT with zero console/page errors, and the static fallback returns when an embed fails. |
| `npm run test:e2e:integrations` | Playwright regression for the integrations catalogue. |
| `npm run test:e2e:i18n` | i18n screenshot and parity suite; writes the plain user-guide screenshots and `mapping.json` under `workdocs/screenshots/normal/`. |
| `npm run test:e2e:i18n:report` | Same suite in report mode (`UI_REPORT_MODE=true`); writes the bordered, numbered localization screenshots and `mapping.json` under `workdocs/screenshots/report/`. |
| `npm run test:app` | Jest unit tests. |
| `npm run test:visual` | Playwright visual regression suite. |
| `npm run lint` | Runs ESLint across the repository. |
| `npm run docs` | Regenerates `README.md` from `workdocs/Readme.md` and stages the documentation bundle. |

`build:app`, `build:app:prod` and `build:gh:pages` run `collect:data`, `collect:integrations` and `check:content` first through their `prebuild:*` hooks, so a stale roster, an ungrounded integration, untranslated copy or an unmanifested capture fails the build before Angular runs. The standalone Pages build is the exception: without the umbrella `.gitmodules`, `collect:data` preserves the committed roster rather than reconciling it. `collect:module-apis` is a separate, deterministic grounding step and must be run intentionally after the sibling module source changes.

### Project Structure

```text
src/
  app/
    app.component.ts      # root component
    app.config.ts         # Angular, Ionic, router and i18n providers
    app.routes.ts         # lazy route table under the layout shell
    components/           # layout, navigation, page sections, code block, list renderers and pipes
    pages/                # one standalone component per route (module detail, integrations, app showcase, ...)
    services/             # ContentService, SiteService, LocaleService, SeoService, SlogansService, slogan-selection
    models/ seed/ structure/
  assets/
    brand/                # logos, support icons and product captures
    data/                 # JSON content and generated manifests (modules, module-apis, integrations, apps, slogans, screenshots)
    i18n/                 # en_en, en_us, pt_pt and pt_br catalogues
scripts/                  # data/API collectors, content gates, screenshot provenance, base-href assertion
scripts/catalogs/         # canonical EN/PT site copy and the authored PT slogan pool
tests/                    # Jest unit tests and Playwright e2e, visual and i18n specs
workdocs/                 # README sources, generated user-guide screenshots, reports and diagrams
```

### Editing Content

- Site-wide settings (brand, navigation, CTA, contact, categories, labels and UI copy) live in `src/assets/data/site.json`.
- The module roster is reconciled from the umbrella `.gitmodules`; authored additions go in `modules.auto.json`. Run `npm run collect:data` to regenerate `modules.json`, `module-versions.json`, `slogans.json` and `news.json` instead of editing generated assets by hand.
- Module API content is grounded from the module source. Update the source `@example`/JSDoc, then run `npm run collect:module-apis` to regenerate `module-apis.json` and `gap-register.json`; never hand-edit those generated assets, and do not fill a gap by inventing an example.
- Integrations content is grounded from the sibling `@decaf-ts/integrations` package. Run `npm run collect:integrations` after that source changes; the pinned commit, the 13 categories and the honest gap register are emitted by the collector.
- The rotating footer slogan is data-driven. Add authored Portuguese lines to `scripts/catalogs/slogans-pt.json` (index-aligned with each module's English entries) and run `npm run collect:data`; the selector falls back to English when a module has no localized line. Generic versus module-scoped selection is code, not content.
- Page copy for plans, apps, user stories, plugins and the showcase lives in `plans.json`, `apps.json`, `user-stories.json`, `plugins.json` and `demo-registry.json`. An app showcase entry in `apps.json` carries its overview, features with honest `evidenceStatus` labels, workflows, module list, stack note and `captures`; every capture `file` must be a `screenshots.json` manifest entry.
- Add every user-visible string to both canonical catalogues, `scripts/catalogs/site-copy-en.json` and `site-copy-pt.json`, then mirror the key into all four `src/assets/i18n/` files. `check:i18n` rejects drift and placeholders.
- A new product screenshot needs a `screenshots.json` entry (status, screen, component, data source and `sha256`) and the matching file under `src/assets/brand/app/`; keep `counts.total` in step. `check:screenshots` rejects unmanifested images.

### Verification

```bash
npm run check:content
npm run lint
npm run test:e2e
npm run test:e2e:integrations
```

To reproduce the Pages build locally, run `BASE_HREF=/web-page/ npm run build:gh:pages` and then `node scripts/assert-base-href.cjs /web-page/` to confirm the emitted base href and the `404.html` copy.

### Documentation Screenshots

`npm run test:e2e:i18n` produces the user-guide screenshots in `workdocs/screenshots/normal/`, and `npm run test:e2e:i18n:report` produces the bordered, numbered localization set in `workdocs/screenshots/report/`. Both write a `mapping.json` that ties each page id to its capture. They run against the built app and are documentation artifacts generated from the real UI; the suite itself is owned by the testing scope.

### Deployment

`.github/workflows/static.yml` deploys the site to GitHub Pages on every push to `master` and on manual dispatch. It checks out only this repository, installs from the lockfile, runs `npm run build:gh:pages` with `BASE_HREF=/web-page/`, asserts the emitted base href with `scripts/assert-base-href.cjs`, and uploads `www/` as the Pages artifact. Because that checkout is standalone, the umbrella `.gitmodules` is absent and `collect:data` preserves the committed `src/assets/data/` roster assets (`modules.json`, `module-versions.json`, `slogans.json`, `modules.auto.json`) instead of regenerating them; to change the published roster, run `npm run collect:data` in the umbrella workspace and commit the regenerated assets. The `/web-page/` base href is pinned independently of the repository folder name; change it only together with the Pages base path.
