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
