[![decaf-ts website banner](./workdocs/assets/decaf-logo.svg)](https://decaf-ts.github.io/wep-page/)
## decaf-ts Website

The public website for the [decaf-ts](https://github.com/decaf-ts) framework: a content-driven Angular application that presents the framework's features, module and plugin catalogues, documentation entry points, licensing, user stories, live showcase demos and release news.

> Live site: [decaf-ts.github.io/wep-page](https://decaf-ts.github.io/wep-page/). This README is generated from the sources under [`workdocs/`](./workdocs) by `npm run docs`; edit those files, never this one.


![License](https://img.shields.io/github/license/decaf-ts/wep-page.svg?style=plastic)
![GitHub language count](https://img.shields.io/github/languages/count/decaf-ts/wep-page?style=plastic)
![GitHub top language](https://img.shields.io/github/languages/top/decaf-ts/wep-page?style=plastic)

[![CodeQL](https://github.com/decaf-ts/wep-page/actions/workflows/codeql-analysis.yml/badge.svg)](https://github.com/decaf-ts/wep-page/actions/workflows/codeql-analysis.yml)
[![Snyk Analysis](https://github.com/decaf-ts/wep-page/actions/workflows/snyk-analysis.yaml/badge.svg)](https://github.com/decaf-ts/wep-page/actions/workflows/snyk-analysis.yaml)
[![Deploy static content to Pages](https://github.com/decaf-ts/wep-page/actions/workflows/static.yml/badge.svg)](https://github.com/decaf-ts/wep-page/actions/workflows/static.yml)

![Open Issues](https://img.shields.io/github/issues/decaf-ts/wep-page.svg)
![Closed Issues](https://img.shields.io/github/issues-closed/decaf-ts/wep-page.svg)
![Pull Requests](https://img.shields.io/github/issues-pr-closed/decaf-ts/wep-page.svg)
![Maintained](https://img.shields.io/badge/Maintained%3F-yes-green.svg)

![Forks](https://img.shields.io/github/forks/decaf-ts/wep-page.svg)
![Stars](https://img.shields.io/github/stars/decaf-ts/wep-page.svg)
![Watchers](https://img.shields.io/github/watchers/decaf-ts/wep-page.svg)

![Node Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fdecaf-ts%2Fwep-page%2Fmaster%2Fpackage.json&label=Node&query=$.engines.node&colorB=blue)
![NPM Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fdecaf-ts%2Fwep-page%2Fmaster%2Fpackage.json&label=NPM&query=$.engines.npm&colorB=purple)



### Description

This repository is the decaf-ts framework presentation site. It publishes:

- the framework's value proposition, feature grid and supported platforms;
- the module catalogue and plugin catalogue, with documentation and repository links for every entry;
- getting-started and documentation entry points, showcase demos and user stories;
- license and enterprise plans, the community page, release news and the FAQ.

All page content lives in the JSON assets and translation catalogues under `src/assets/`, so editorial updates do not require TypeScript changes. The production build is a static bundle deployed to GitHub Pages.


### Architecture

The site is a standalone **Angular** application built with Angular and Ionic standalone components. Every page is rendered from bundled JSON content and translation catalogues rather than hard-coded copy.

- `src/app/app.config.ts` bootstraps the app with Ionic in Material mode, `HttpClient`, zone-based change detection, the router and the decaf i18n provider (`en_en` fallback, catalogues served from `assets/i18n/`).
- `src/app/app.routes.ts` mounts every page lazily under a single `WebAppLayoutComponent` shell, so navigation and footer persist across navigation. The aliases `docs` -> `documentation` and `pricing` -> `license` redirect, and any unknown route renders the not-found page.
- Pages: home, features, modules and module detail, plugins, documentation, showcase, user stories, license, enterprise, news, community, apps, FAQ and not-found.
- `ContentService` is the single read-only gateway to `src/assets/data/`. It fetches each asset once, caches it with `shareReplay`, exposes typed observables and resolves localized `{ en, pt }` values against the active language with an `en` fallback.
- `SiteService` builds the seed and repository models consumed by the list and detail components; `LocaleService`, `SeoService` and `SlogansService` handle language selection, per-page metadata and module slogans.

#### Content assets

| Asset | Purpose |
| --- | --- |
| `site.json` | Brand, navigation, CTA, contact, category labels, release version and UI copy. |
| `modules.json` | Reconciled module roster. The umbrella repository `.gitmodules` is the source of truth for membership and order; `modules.auto.json` carries authored fill-ins and is reconciled by `collect:data`. |
| `plugins.json` | Plugin packages, contribution kinds, decorators, capabilities and authored examples. |
| `plans.json` | License and plan tracks (framework, with-AI, enterprise) plus the legal disclaimer. |
| `apps.json` | decaf-ts applications linked from the apps page. |
| `user-stories.json` | Personas and the user stories rendered on the user-stories page. |
| `screenshots.json`, `captures-README.md`, `capture-dependency-basis.json` | Product-capture provenance manifest, counts and the documented basis for each capture. |
| `demo-registry.json` | Showcase live-demo iframe contract and the external demos it embeds. |
| `slogans.json`, `module-versions.json`, `news.json`, `modules.json` | Generated or refreshed by `npm run collect:data` from the installed `@decaf-ts` packages, the workspace roster and public GitHub releases. |

#### Localization

- The shipped catalogues are `src/assets/i18n/en_en.json`, `en_us.json`, `pt_pt.json` and `pt_br.json`.
- The canonical copy lives in `scripts/catalogs/site-copy-en.json` and `site-copy-pt.json`. `npm run check:i18n` enforces key-for-key parity between the two catalogues and all four shipped locale files, currently 351 keys, and rejects empty or placeholder values.
- Every localized `{ en, pt }` value in the data assets must carry both languages; the same gate rejects missing translations.

#### Screenshot provenance

`npm run check:screenshots` enforces a two-way contract between `src/assets/brand/app/` and `src/assets/data/screenshots.json`: every product image needs a manifest entry with a `real`, `partial` or `illustrative` status, complete provenance fields and a matching `sha256`; every manifest entry must exist on disk; and every `assets/brand/app/<file>` reference under `src/**` must resolve to a manifest entry.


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


### Related

- [decaf-ts/core](https://github.com/decaf-ts/core) - the framework core this site documents.
- [decaf-ts/for-angular](https://github.com/decaf-ts/for-angular) - the Angular integration used by the site.
- [decaf-ts](https://github.com/decaf-ts) - the full module and plugin catalogue.


### Social

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/TiagoVenceslau/)


#### Languages

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![Sass](https://img.shields.io/badge/Sass-CC6699?style=for-the-badge&logo=sass&logoColor=white)
![JSON](https://img.shields.io/badge/JSON-000000?style=for-the-badge&logo=json&logoColor=white)

## Getting Help

Bug reports, questions and suggestions are welcome on the [issue tracker](https://github.com/decaf-ts/wep-page/issues/new/choose). For anything that should not be public, email [hello@decaf-ts.dev](mailto:hello@decaf-ts.dev).

## Contributing

Contributions are welcome. Read the [contributing guide](./workdocs/tutorials/Contributing.md) before opening a pull request, and run `npm run lint`, `npm run check:content` and the relevant Playwright suites first.

## Supporting

The simplest way to support the project is to contribute, report issues and star the repositories.

## License

Released under the [MIT License](./LICENSE.md).

By developers, for developers...

