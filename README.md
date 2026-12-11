[![decaf-ts website banner](./workdocs/assets/decaf-logo.svg)](https://decaf-ts.github.io/wep-page/)
## decaf-ts Website

The public website for the [decaf-ts](https://github.com/decaf-ts) framework: a content-driven Angular application that presents the framework's features, module and plugin catalogues, per-module API pages, the integrations catalogue, application showcases, documentation entry points, licensing, user stories, live showcase demos and release news, with a rotating module-scoped slogan in the footer.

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
- a dedicated page per module (`/modules/:name`) with its grounded main APIs and one section per public export/submodule, each backed by a real source example;
- a dedicated integrations catalogue (`/integrations`) covering every public `@decaf-ts/integrations` entrypoint at a pinned HEAD;
- application showcases for the reference apps built on decaf-ts (`/apps`, `/apps/:id`), with honest evidence labels and real captures;
- getting-started and documentation entry points, showcase demos and user stories;
- license and enterprise plans, the community page, release news and the FAQ.

Page copy lives in the JSON assets and translation catalogues under `src/assets/`, so editorial updates do not require TypeScript changes. Module API and integration content is grounded from the sibling source trees by the build-time collectors and records gaps instead of inventing content. A rotating, module-scoped slogan fills the footer. The production build is a static bundle deployed to GitHub Pages.


### Architecture

The site is a standalone **Angular** application built with Angular and Ionic standalone components. Every page is rendered from bundled JSON content and translation catalogues rather than hard-coded copy.

- `src/app/app.config.ts` bootstraps the app with Ionic in Material mode, `HttpClient`, zone-based change detection, the router and the decaf i18n provider (`en_en` fallback, catalogues served from `assets/i18n/`).
- `src/app/app.routes.ts` mounts every page lazily under a single `WebAppLayoutComponent` shell, so navigation and footer persist across navigation. The route table is: home (`/`), `features`, `modules`, module detail (`/modules/:name`), `integrations` (`/modules/integrations` redirects to `/integrations`), `plugins`, `documentation` (`/docs` redirects to it), `showcase`, `user-stories`, `license` (`/pricing` redirects to it), `enterprise`, `news`, `community`, `apps`, app showcase (`/apps/:id`), `faq` and the wildcard not-found page.
- Pages: home, features, modules and module detail, integrations, plugins, documentation, showcase, user stories, license, enterprise, news, community, apps and app showcase, FAQ and not-found.
- `ContentService` is the single read-only gateway to `src/assets/data/`. It fetches each asset once, caches it with `shareReplay`, exposes typed observables and resolves localized `{ en, pt }` values against the active language with an `en` fallback. It also exposes the grounded `moduleApis` and `integrations` streams.
- `SiteService` builds the seed and repository models consumed by the list and detail components; `LocaleService`, `SeoService` and `SloganService` handle language selection, per-page metadata and the rotating footer slogan.

#### Module API pages (`/modules/:name`)

Each module detail page joins the roster record in `modules.json` with its grounded API presentation data in `module-apis.json`: a role, the module's main APIs and one subsection per public export or submodule, each with a real source `@example` (syntax-highlighted by `CodeBlockComponent`), a "what this does" line and a source-path citation. An unknown module name renders the inline not-found state rather than an empty page.

`scripts/collect-module-apis.cjs` builds `module-apis.json` and `gap-register.json` by reading the sibling module source at the umbrella monorepo HEAD (33 modules and 351 export subsections at the time of writing). It never reads the network and never invents content: every export it cannot ground is written to `gap-register.json` instead. The collector is deterministic and idempotent, preserves the previous asset when sibling source trees are absent, and is run explicitly with `npm run collect:module-apis`; it is intentionally not part of the `prebuild:*` chain.

#### Integrations catalogue (`/integrations`)

`/integrations` is a dedicated catalogue of every public `@decaf-ts/integrations` entrypoint at a pinned HEAD commit, grouped into 13 readable categories (currently 81 entrypoints). `scripts/collect-integrations.cjs` emits `integrations.json` with a grounded description per entrypoint, its real exported key APIs, an example and an `exampleGrounded` marker, pinned GitHub/JSDoc links and an honest gap register for entries that are import-only or flat re-exports. The collector records the commit it pinned and is wired into every `prebuild:*` hook as `npm run collect:integrations`.

#### Application showcases (`/apps`, `/apps/:id`)

The apps page lists the reference applications from `apps.json`; each card links to `/apps/:id`, a full showcase with overview, grounded capabilities, real usage workflows, the decaf modules the app builds on, its stack note and its captures. `evidenceStatus` is the honest label (`real`, `partial`, `illustrative` or `gap`), and every capture is resolved through the `screenshots.json` provenance manifest. An unknown id renders the not-found state.

#### Rotating slogan footer

`SiteFooterComponent` renders a rotating slogan in the footer bottom bar, selected by `SloganService` through the framework-free, deterministic `src/app/services/slogan-selection.ts` module. The scope rule is: generic pages draw from every module's pool plus the `global` pool; `/modules/:name` and `/integrations` (including the `/modules/integrations` alias) draw only from that module, falling back to the generic pool when a scoped module ships no slogans. EN and PT pools are supported, with PT falling back to English for entries that have no localized line. The slogan rotates on every `NavigationEnd` and language change and excludes the previous slogan when at least one alternative exists, so navigation never repeats it immediately. Selection is a pure function with an injectable RNG and is unit-tested without Angular, HTTP or the DOM.

`slogans.json` is produced by `npm run collect:data`. The installed decaf packages only publish English slogans, so the collector attaches authored Portuguese lines from `scripts/catalogs/slogans-pt.json` as `SloganPt`, index-aligned with each module's deduped English entries.

#### Content assets

| Asset | Purpose |
| --- | --- |
| `site.json` | Brand, navigation, CTA, contact, category labels, release version and UI copy. |
| `modules.json` | Reconciled module roster. The umbrella repository `.gitmodules` is the source of truth for membership and order; `modules.auto.json` carries authored fill-ins and is reconciled by `collect:data`. In a standalone checkout without that `.gitmodules` (the Pages build), the committed `modules.json` is used as-is. |
| `module-apis.json`, `gap-register.json` | Grounded per-module API presentation data (role, main APIs and per-export subsections) and the honest register of exports that could not be grounded. Generated by `collect:module-apis`. |
| `integrations.json` | Dedicated `@decaf-ts/integrations` catalogue: pinned commit, categories, grounded entrypoints and gap register. Generated by `collect:integrations`. |
| `plugins.json` | Plugin packages, contribution kinds, decorators, capabilities and authored examples. |
| `plans.json` | License and plan tracks (framework, with-AI, enterprise) plus the legal disclaimer. |
| `apps.json` | Reference applications: list fields for `/apps` and the showcase fields (overview, features, workflows, captures, stack note) for `/apps/:id`. |
| `user-stories.json` | Personas and the user stories rendered on the user-stories page. |
| `screenshots.json`, `captures-README.md`, `capture-dependency-basis.json` | Product-capture provenance manifest, its count/legend fields and the documented basis for each capture. |
| `demo-registry.json` | Showcase live-demo iframe contract and the external demos it embeds. |
| `slogans.json`, `module-versions.json`, `news.json` | Generated or refreshed by `npm run collect:data` from the installed `@decaf-ts` packages, the workspace roster, the authored PT slogan catalogue and public GitHub releases. |

#### Localization

- The shipped catalogues are `src/assets/i18n/en_en.json`, `en_us.json`, `pt_pt.json` and `pt_br.json`.
- The canonical copy lives in `scripts/catalogs/site-copy-en.json` and `site-copy-pt.json`. `npm run check:i18n` enforces key-for-key parity between the two catalogues and all four shipped locale files, currently 394 keys, and rejects empty or placeholder values.
- Every localized `{ en, pt }` value in the data assets must carry both languages; the same gate rejects missing translations.

#### Build-time collectors and content gates

- `npm run collect:data` reconciles the module roster and regenerates `modules.json`, `modules.auto.json`, `module-versions.json`, `slogans.json` (with `SloganPt`), `news.json` and `news-copy.json`. When the umbrella `.gitmodules` is absent (a standalone checkout, as in the Pages workflow) it preserves the committed roster assets and skips regeneration instead of shipping an empty roster.
- `npm run collect:integrations` regenerates `integrations.json` from the sibling `@decaf-ts/integrations` source at a pinned HEAD commit.
- `npm run collect:module-apis` regenerates `module-apis.json` and `gap-register.json` from sibling module source (run explicitly; not in `prebuild:*`).
- `build:app`, `build:app:prod` and `build:gh:pages` run their `prebuild:*` hook first: `collect:data`, then `collect:integrations`, then `check:content`. A stale roster, an ungrounded integration, a translation drift or an unmanifested capture therefore fails the build before Angular runs. The standalone Pages build is the exception: without the umbrella `.gitmodules`, `collect:data` preserves the committed roster rather than reconciling it.
- `npm run check:content` runs `check:i18n` followed by `check:screenshots`.

#### Screenshot provenance and data grounding

`npm run check:screenshots` enforces a two-way contract between `src/assets/brand/app/` and `src/assets/data/screenshots.json`: the entry count must match the manifest's `counts.total`; every product image needs an entry with a `real`, `partial` or `illustrative` status, the provenance fields `screen`, `component`, `dataSource` and a matching `sha256`; every manifest entry must exist on disk; and every `assets/brand/app/<file>` reference under `src/**` must resolve to a manifest entry. This is the gate that keeps an unlabelled mockup out of a product-evidence slot.

The same honesty rule applies to generated API content: `gap-register.json` and the integrations `gaps` array record anything the collectors could not ground, and the pages render those gaps explicitly instead of filling them in.

The user-guide and localization screenshots are produced by running the existing `ui-i18n-screenshots` Playwright suite: `npm run test:e2e:i18n` writes the plain-view set to `workdocs/screenshots/normal/` with its `mapping.json`, and `UI_REPORT_MODE=true npm run test:e2e:i18n:report` (or `npm run test:e2e:i18n:report`) writes the bordered, numbered localization set to `workdocs/screenshots/report/` with its own `mapping.json`. These are documentation artifacts generated from the real built app; the test itself is owned by the testing scope, not edited here.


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

