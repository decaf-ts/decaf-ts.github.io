### Getting Started

#### Prerequisites

- Node.js `>=20.0.0` and npm `>=10.0.0`, matching the `engines` field in `package.json`.
- A checkout of the `decaf-ts` umbrella workspace with this repository at `./web-page`, the sibling modules installed, and workspace dependencies installed. The data collector reads the umbrella `.gitmodules` and `node_modules/@decaf-ts` to build the module roster.

```bash
npm install
npm start
```

`npm start` clears the Angular cache and serves the development configuration on `http://localhost:8111`.

### Scripts

| Script | What it does |
| --- | --- |
| `npm start` | Clears `.angular` and runs the Angular dev server on `localhost:8111` (`development` configuration). |
| `npm run build:app:prod` | Production Angular build into `www/`. |
| `npm run build:gh:pages` | Production build for GitHub Pages with base href `${BASE_HREF:-/web-page/}`, then copies `www/index.html` to `www/404.html` so client-side routes survive a direct hit. |
| `npm run check:content` | Runs the content gates: `check:i18n` followed by `check:screenshots`. |
| `npm run check:i18n` | Enforces 351-key parity between the EN/PT catalogues and the four shipped locale files, and rejects empty or placeholder strings. |
| `npm run check:screenshots` | Enforces screenshot provenance across the manifest: every entry carries status, provenance fields and `sha256`; no unmanifested image and no unmanifested `assets/brand/app/` reference. |
| `npm run test:e2e:showcase` | Playwright regression: every "Load live demo" button mounts a sandboxed iframe in EN and PT with zero console/page errors, and the static fallback returns when an embed fails. |
| `npm run lint` | Runs ESLint across the repository. |
| `npm run docs` | Regenerates `README.md` from `workdocs/Readme.md` and stages the documentation bundle. |
| `npm run collect:data` | Regenerates `slogans.json`, `module-versions.json`, `modules.json`, `modules.auto.json`, `news.json` and `news-copy.json` from the installed `@decaf-ts` packages, the umbrella `.gitmodules` roster and public GitHub releases. |
| `npm run test:app` | Jest unit tests. |
| `npm run test:e2e` | Playwright end-to-end suite. |
| `npm run test:visual` | Playwright visual regression suite. |
| `npm run test:e2e:i18n` | i18n screenshot and parity suite. |

`build:app`, `build:app:prod` and `build:gh:pages` run `collect:data` and `check:content` first through their `prebuild:*` hooks, so a stale roster or untranslated asset fails the build before Angular runs.

### Project Structure

```text
src/
  app/
    app.component.ts      # root component
    app.config.ts         # Angular, Ionic, router and i18n providers
    app.routes.ts         # lazy route table under the layout shell
    components/           # layout, navigation, page sections, list renderers and pipes
    pages/                # one standalone component per route
    services/             # ContentService, SiteService, LocaleService, SeoService, SlogansService
    models/ seed/ structure/
  assets/
    brand/                # logos, support icons and product captures
    data/                 # JSON content and generated manifests
    i18n/                 # en_en, en_us, pt_pt and pt_br catalogues
scripts/                  # data collection, content/i18n/screenshot gates, base-href assertion
tests/                    # Jest unit tests and Playwright e2e, visual and i18n specs
workdocs/                 # README sources, reports and diagrams
```

### Editing Content

- Site-wide settings (brand, navigation, CTA, contact, categories, labels and UI copy) live in `src/assets/data/site.json`.
- The module roster is reconciled from the umbrella `.gitmodules`; authored additions go in `modules.auto.json`. Run `npm run collect:data` to regenerate `modules.json`, `module-versions.json`, `slogans.json` and `news.json` instead of editing generated assets by hand.
- Page copy for plans, apps, user stories, plugins and the showcase lives in `plans.json`, `apps.json`, `user-stories.json`, `plugins.json` and `demo-registry.json`.
- Add every user-visible string to both canonical catalogues, `scripts/catalogs/site-copy-en.json` and `site-copy-pt.json`, then mirror the key into all four `src/assets/i18n/` files. `check:i18n` rejects drift and placeholders.
- A new product screenshot needs a `screenshots.json` entry (status, screen, component, data source and `sha256`) and the matching file under `src/assets/brand/app/`; `check:screenshots` rejects unmanifested images.

### Verification

```bash
npm run check:content
npm run lint
npm run test:e2e:showcase
```

To reproduce the Pages build locally, run `BASE_HREF=/web-page/ npm run build:gh:pages` and then `node scripts/assert-base-href.cjs /web-page/` to confirm the emitted base href and the `404.html` copy.

### Deployment

`.github/workflows/static.yml` deploys the site to GitHub Pages on every push to `master` and on manual dispatch. It installs from the lockfile, runs `npm run build:gh:pages` with `BASE_HREF=/web-page/`, asserts the emitted base href with `scripts/assert-base-href.cjs`, and uploads `www/` as the Pages artifact. The `/web-page/` base href is pinned independently of the repository folder name; change it only together with the Pages base path.
