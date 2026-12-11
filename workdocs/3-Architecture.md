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
