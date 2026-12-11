import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { Observable, combineLatest, firstValueFrom, map, shareReplay } from 'rxjs';

/**
 * @module app/services/ContentService
 * @description Single read-only gateway between the rev-4 web-page components and
 * the bundled JSON content under `assets/data/`. Every asset is fetched once,
 * cached with `shareReplay`, and exposed as a typed RxJS `Observable`, so the
 * pages stay free of direct `HttpClient` usage and repeated navigation never
 * re-downloads a payload.
 * @summary Owns the typed shape of every site asset, resolves localized
 * `{ en, pt }` values against the active translation language, filters excluded
 * modules defensively, and maps capture files to their manifest entries and public
 * paths. `ContentService` is provided in root and is the content contract every
 * page component consumes.
 */

/**
 * @description Localized content value as authored by the content team.
 * @summary Either a plain string (legacy, single-locale copy) or a map of locale
 * code to string such as `{ en: '...', pt: '...' }`. Consumers read it through
 * {@link ContentService.locale} so the active language is always resolved with an
 * `en` fallback.
 * @typedef {string | Record<string, string> | null | undefined} LocalizedValue
 * @memberOf module:app/services/ContentService
 */
export type LocalizedValue = string | Record<string, string> | null | undefined;

/**
 * @description One entry of the site's primary navigation.
 * @interface NavItem
 * @memberOf module:app/services/ContentService
 */
export interface NavItem {
  key: string;
  label: LocalizedValue;
  href: string;
}

/**
 * @description Typed shape of `assets/data/site.json`, the site-wide configuration
 * asset (brand, navigation, calls to action, contact endpoints, promotional
 * snippets and UI labels).
 * @interface SiteConfig
 * @memberOf module:app/services/ContentService
 */
export interface SiteConfig {
  brand: { name: string; wordmark: string; mark: string };
  nav: NavItem[];
  cta: { label: LocalizedValue; href: string };
  github: { url: string; label: string; api?: string };
  discord: { url: string };
  contact: { email: string; endpoint?: string | null; repo?: string };
  exclusions: string[];
  rosterExclusions: string[];
  moduleCount: number;
  packageCount: number;
  featuredModules: string[];
  demoModules: string[];
  categories: { id: string; label: LocalizedValue }[];
  release: { version: string };
  labels: Record<string, LocalizedValue> & {
    status?: Record<string, LocalizedValue>;
  };
  moduleCountNote?: LocalizedValue;
  packageCountNote?: LocalizedValue;
  searchPlaceholder?: LocalizedValue;
  uiText: Record<string, LocalizedValue>;
  captureCaptions?: Record<string, LocalizedValue>;
  snippets?: Record<string, string>;
}

/**
 * @description One module entry of the merged `assets/data/modules.json` roster.
 * @summary Enriches the authored record with the installed version
 * (`module-versions.json`), the ownership licence, the catalogue category, the
 * documentation/repository links, and the localized marketing copy consumed by
 * the modules, docs and detail pages.
 * @interface ModuleDoc
 * @memberOf module:app/services/ContentService
 */
export interface ModuleDoc {
  name: string;
  package: string;
  version?: string;
  license?: string;
  category?: string;
  title: LocalizedValue;
  summary: LocalizedValue;
  description: LocalizedValue;
  links: { repo?: string; docs?: string; githubPages?: string | null; storyboard?: string | null };
  features?: { title: LocalizedValue; description: LocalizedValue }[];
  examples?: { title: LocalizedValue; context?: LocalizedValue; lang?: string; code?: string }[];
  tutorials?: { title: LocalizedValue; summary?: LocalizedValue; code?: string }[];
}

/**
 * @description One grounded example of a module's most-used APIs.
 * @interface ModuleMainApi
 * @memberOf module:app/services/ContentService
 */
export interface ModuleMainApi {
  name: LocalizedValue;
  description: LocalizedValue;
  lang?: string;
  example?: string;
  whatThisDoes?: LocalizedValue;
  source: string;
}

/**
 * @description One per-export/submodule API subsection of a module.
 * @interface ModuleApiExport
 * @memberOf module:app/services/ContentService
 */
export interface ModuleApiExport {
  name: string;
  subpath: string;
  importPath: string;
  description: { en: string; pt: string };
  lang?: string;
  example?: string;
  whatThisDoes?: { en: string; pt: string };
  source: string;
  exampleGrounded?: boolean;
}

/**
 * @description Grounded API presentation data for one module.
 * @interface ModuleApiData
 * @memberOf module:app/services/ContentService
 */
export interface ModuleApiData {
  role: LocalizedValue;
  mainApis: ModuleMainApi[];
  exports: ModuleApiExport[];
}

/**
 * @description One integration of the dedicated integrations catalogue
 * (`assets/data/integrations.json`).
 * @summary A single public entrypoint of `@decaf-ts/integrations`, with its
 * category, grounded description, real exported key APIs, an optional grounded
 * code example and pinned GitHub/JSDoc links.
 * @interface IntegrationEntry
 * @memberOf module:app/services/ContentService
 */
export interface IntegrationEntry {
  id: string;
  category: string;
  name: string;
  subpaths: string[];
  importPath: string;
  description: { en: string; pt: string };
  keyApis: string[];
  lang?: string;
  example?: string;
  whatThisDoes: { en: string; pt: string };
  source: string;
  exampleSource?: string;
  github: string;
  docs: string;
  docsLabel?: string;
  exampleGrounded: boolean;
  exampleKind: 'usage' | 'import';
  gap?: { en: string; pt: string } | null;
}

/**
 * @description One readable category of the integrations catalogue.
 * @interface IntegrationCategory
 * @memberOf module:app/services/ContentService
 */
export interface IntegrationCategory {
  id: string;
  title: LocalizedValue;
  blurb: LocalizedValue;
}

/**
 * @description An honest gap entry for an integration that could not be fully
 * grounded at HEAD (for example, import-only or a flat re-export).
 * @interface IntegrationGap
 * @memberOf module:app/services/ContentService
 */
export interface IntegrationGap {
  id: string;
  name: string;
  subpath: string;
  reason: { en: string; pt: string };
}

/**
 * @description Typed shape of `assets/data/integrations.json`: the pinned
 * source revision, the readable categories, one same-depth record per
 * integration and the honest gap register.
 * @interface IntegrationsData
 * @memberOf module:app/services/ContentService
 */
export interface IntegrationsData {
  generatedFrom: string;
  commit: string;
  version: string;
  repo: string;
  entrypointCount: number;
  integrationCount: number;
  categories: IntegrationCategory[];
  integrations: IntegrationEntry[];
  gaps: IntegrationGap[];
}

/**
 * @description One supported platform shown in the homepage "supports" strip.
 * @interface SupportItem
 * @memberOf module:app/services/ContentService
 */
export interface SupportItem {
  name: string;
  icon: string;
}

/**
 * @description One provenance-labelled product screenshot of the capture
 * manifest (`assets/data/screenshots.json`).
 * @summary The `status` field distinguishes a real capture from a partial or
 * illustrative rendering, so the UI never presents a mock as a real screenshot.
 * @interface CaptureEntry
 * @memberOf module:app/services/ContentService
 */
export interface CaptureEntry {
  file: string;
  screen: string;
  component: string;
  dataSource: string;
  status: 'real' | 'partial' | 'illustrative' | 'gap';
  viewport: string;
  route?: string;
  description?: string;
  sha256?: string;
}

/**
 * @description Provenance manifest for every product capture, including the
 * aggregate status counts and the source revision it was generated from.
 * @interface CaptureManifest
 * @memberOf module:app/services/ContentService
 */
export interface CaptureManifest {
  counts: { total: number; real: number; partial: number; illustrative?: number; gap: number };
  entries: CaptureEntry[];
  revisionPin?: string;
  generatedAt?: string;
}

/**
 * @description One plugin package listed on the plugins and documentation pages.
 * @interface PluginPackage
 * @memberOf module:app/services/ContentService
 */
export interface PluginPackage {
  id: string;
  name: string;
  version: string;
  role: LocalizedValue;
  apiVersion: number;
  licence: string;
  repo: string;
  docs: string;
  summary: LocalizedValue;
}

/**
 * @description Typed shape of `assets/data/plugins.json`: the plugin package
 * registry, the contribution kinds, the decorator/capability vocabulary and the
 * authored examples.
 * @interface PluginsData
 * @memberOf module:app/services/ContentService
 */
export interface PluginsData {
  packages: PluginPackage[];
  contributionKinds: { id: string; label: LocalizedValue; description: LocalizedValue }[];
  decorators: string[];
  capabilities: string[];
  manifest: Record<string, unknown>;
  examples: { id: string; title: LocalizedValue; lang: string; code: string }[];
  notes: LocalizedValue;
}

/**
 * @description Typed shape of `assets/data/plans.json`: the licence/plan tracks
 * (free vs commercial), the fact list and the legal disclaimer rendered by the
 * license page.
 * @interface PlansData
 * @memberOf module:app/services/ContentService
 */
export interface PlansData {
  title: LocalizedValue;
  intro: LocalizedValue;
  tracks: {
    id: string;
    name: LocalizedValue;
    license: LocalizedValue;
    label: LocalizedValue;
    description: LocalizedValue;
    cta: LocalizedValue;
    href: string;
  }[];
  facts: { label: LocalizedValue; value: LocalizedValue }[];
  disclaimer: LocalizedValue;
}

/**
 * @description One live demo iframe of the showcase demo registry.
 * @summary Carries the embed URL (`src`), the external `openUrl`, the expected
 * `aspect` ratio and the static `fallback` image rendered before the iframe is
 * loaded (or when it fails).
 * @interface IframeEntry
 * @memberOf module:app/services/ContentService
 */
export interface IframeEntry {
  id: string;
  renderer: string;
  package?: string;
  title: LocalizedValue;
  description?: LocalizedValue;
  src: string;
  openUrl: string;
  aspect: string;
  fallback: string;
  status: string;
}

/**
 * @description Typed shape of `assets/data/demo-registry.json`: the iframe
 * contract, the live demo entries and the React renderer swap contract.
 * @interface DemoRegistry
 * @memberOf module:app/services/ContentService
 */
export interface DemoRegistry {
  iframeContract: Record<string, unknown>;
  iframes: IframeEntry[];
  reactSwap: { renderer: string; status: string; contract: Record<string, string>; note: LocalizedValue };
}

/**
 * @description One code example of a showcase highlight.
 * @interface ShowcaseExample
 * @memberOf module:app/services/ContentService
 */
export interface ShowcaseExample {
  title: LocalizedValue;
  lang?: string;
  code?: string;
}

/**
 * @description One highlight card of `assets/data/showcase.json`.
 * @interface ShowcaseHighlight
 * @memberOf module:app/services/ContentService
 */
export interface ShowcaseHighlight {
  id?: string;
  slug?: string;
  order?: number;
  title: LocalizedValue;
  tagline: LocalizedValue;
  detail: LocalizedValue;
  modules?: string[] | string;
  codeExamples?: ShowcaseExample[];
}

/**
 * @description One persona-based user story of `assets/data/user-stories.json`,
 * including the honest `gap`/`next` fields and the capture files it references.
 * @interface UserStory
 * @memberOf module:app/services/ContentService
 */
export interface UserStory {
  id: string;
  status: 'real' | 'partial' | 'illustrative' | 'gap';
  title: LocalizedValue;
  summary: LocalizedValue;
  does: LocalizedValue[];
  gap?: LocalizedValue;
  next?: LocalizedValue;
  captures: string[];
}

/**
 * @description Typed shape of `assets/data/user-stories.json`: the personas, the
 * seamless-workflow steps and the stories themselves.
 * @interface UserStoriesData
 * @memberOf module:app/services/ContentService
 */
export interface UserStoriesData {
  personas: { name: LocalizedValue; detail: LocalizedValue }[];
  seamless: LocalizedValue[];
  stories: UserStory[];
}

/**
 * @description One release entry of `assets/data/news.json` (collected from the
 * public GitHub Releases API at build time).
 * @interface NewsItem
 * @memberOf module:app/services/ContentService
 */
export interface NewsItem {
  id: string;
  title: string;
  date: string;
  url: string;
  excerpt?: string;
  repo?: string;
  tag?: string;
}

/**
 * @description One capability feature of a reference application's showcase page.
 * @summary The `status` is the honest evidence label: `real` when the capability
 * is shipped and backed by a capture or grounded source, `partial` when shipped
 * but not fully captured, and `gap` when it is not yet available.
 * @interface AppFeature
 * @memberOf module:app/services/ContentService
 */
export interface AppFeature {
  title: LocalizedValue;
  description: LocalizedValue;
  status?: 'real' | 'partial' | 'illustrative' | 'gap';
}

/**
 * @description One step of an application workflow.
 * @typedef {LocalizedValue} AppWorkflowStep
 * @memberOf module:app/services/ContentService
 */
export type AppWorkflowStep = LocalizedValue;

/**
 * @description One real usage workflow of a reference application.
 * @interface AppWorkflow
 * @memberOf module:app/services/ContentService
 */
export interface AppWorkflow {
  title: LocalizedValue;
  summary?: LocalizedValue;
  steps: AppWorkflowStep[];
}

/**
 * @description One capture reference of a reference application showcase.
 * @summary `file` is a `screenshots.json` manifest entry; the page resolves its
 * provenance, caption and path through {@link ContentService.captureFor} and
 * {@link ContentService.capturePath}.
 * @interface AppCapture
 * @memberOf module:app/services/ContentService
 */
export interface AppCapture {
  file: string;
  status?: 'real' | 'partial' | 'illustrative' | 'gap';
  note?: LocalizedValue;
}

/**
 * @description One application entry of `assets/data/apps.json`. The list style
 * fields feed the `/apps` cards; the showcase fields feed `/apps/:id`.
 * @interface AppItem
 * @memberOf module:app/services/ContentService
 */
export interface AppItem {
  id: string;
  name: string;
  order?: number;
  status: string;
  evidenceStatus?: 'real' | 'partial' | 'illustrative' | 'gap';
  evidenceNote?: LocalizedValue;
  tagline: LocalizedValue;
  description: LocalizedValue;
  overview?: LocalizedValue;
  repo?: string;
  site?: string;
  docs?: string;
  logo?: string;
  screenshot?: string;
  modules?: string[];
  showcase?: string[];
  features?: AppFeature[];
  workflows?: AppWorkflow[];
  captures?: AppCapture[];
  stackNote?: LocalizedValue;
}

/**
 * @description Cached, typed gateway to the bundled site content.
 * @summary Provided in root and injected by every rev-4 page, navigation and
 * footer component. Each asset is fetched once with `HttpClient` and memoized in
 * an in-memory `Map` using `shareReplay`, so navigating between pages never
 * re-requests a payload. The getters expose fully typed observables; the helper
 * methods resolve localized copy, excluded modules, capture provenance and public
 * asset paths consistently across the site.
 * @class
 * @example
 * const content = inject(ContentService);
 * content.site.subscribe((site) => (this.site = site));
 * const title = content.locale(module.title);
 */
@Injectable({ providedIn: 'root' })
export class ContentService {
  private readonly http = inject(HttpClient);
  private readonly translate = inject(TranslateService);
  private readonly cache = new Map<string, Observable<unknown>>();

  /**
   * @description Fetches one `assets/data/<file>` payload once and caches the
   * shared observable.
   * @summary The first call performs the HTTP GET and stores a
   * `shareReplay({ bufferSize: 1, refCount: false })` observable under the file
   * name; later calls return the same observable. The replay keeps the last value
   * warm for late subscribers and never drops the cache when subscribers leave.
   * @template T The typed shape of the asset.
   * @param {string} file - The asset file name, relative to `assets/data/`.
   * @returns {Observable<T>} The shared, replaying observable of the asset.
   * @private
   */
  private load<T>(file: string): Observable<T> {
    if (!this.cache.has(file)) {
      this.cache.set(
        file,
        this.http.get<T>(`assets/data/${file}`).pipe(shareReplay({ bufferSize: 1, refCount: false }))
      );
    }
    return this.cache.get(file) as Observable<T>;
  }

  /**
   * @description The site-wide configuration asset (`site.json`).
   * @returns {Observable<SiteConfig>} Brand, navigation, CTA, contact and label data.
   */
  get site(): Observable<SiteConfig> {
    return this.load<SiteConfig>('site.json');
  }

  /**
   * @description The merged module roster with installed versions injected.
   * @summary Combines `modules.json` with `module-versions.json`, defaulting a
   * missing version to `'source'`, and shares the result.
   * @returns {Observable<ModuleDoc[]>} The ordered, version-enriched modules.
   */
  get modules(): Observable<ModuleDoc[]> {
    return combineLatest([this.load<ModuleDoc[]>('modules.json'), this.versions]).pipe(
      map(([modules, versions]) => modules.map((mod) => ({ ...mod, version: versions[mod.name] || 'source' }))),
      shareReplay({ bufferSize: 1, refCount: false })
    );
  }

  /**
   * @description The grounded per-module API presentation data (`module-apis.json`).
   * @returns {Observable<Record<string, ModuleApiData>>} Module name to role, main
   * APIs and per-export subsections.
   */
  get moduleApis(): Observable<Record<string, ModuleApiData>> {
    return this.load<Record<string, ModuleApiData>>('module-apis.json');
  }

  /**
   * @description The dedicated integrations catalogue (`integrations.json`).
   * @summary Every public `@decaf-ts/integrations` entrypoint at the pinned
   * HEAD, grouped into readable categories with grounded descriptions, real key
   * APIs, examples, pinned source links and an honest gap register.
   * @returns {Observable<IntegrationsData>} The integrations catalogue payload.
   */
  get integrations(): Observable<IntegrationsData> {
    return this.load<IntegrationsData>('integrations.json');
  }

  /**
   * @description The resolved package versions collected at build time.
   * @returns {Observable<Record<string, string>>} Module name to version map.
   */
  get versions(): Observable<Record<string, string>> {
    return this.load<Record<string, string>>('module-versions.json');
  }

  /**
   * @description The supported-platforms strip data (`supports.json`).
   * @returns {Observable<Object>} The supports payload: a localized title and the support items.
   */
  get supports(): Observable<{ title: LocalizedValue; items: SupportItem[] }> {
    return this.load('supports.json');
  }

  /**
   * @description The product capture manifest (`screenshots.json`).
   * @returns {Observable<CaptureManifest>} Provenance-labelled capture entries.
   */
  get captures(): Observable<CaptureManifest> {
    return this.load<CaptureManifest>('screenshots.json');
  }

  /**
   * @description The plugin registry (`plugins.json`).
   * @returns {Observable<PluginsData>} Plugin packages, kinds and examples.
   */
  get plugins(): Observable<PluginsData> {
    return this.load<PluginsData>('plugins.json');
  }

  /**
   * @description The licence/plan tracks (`plans.json`).
   * @returns {Observable<PlansData>} Plan tracks, facts and disclaimer.
   */
  get plans(): Observable<PlansData> {
    return this.load<PlansData>('plans.json');
  }

  /**
   * @description The live demo registry (`demo-registry.json`).
   * @returns {Observable<DemoRegistry>} Iframe entries and the React swap contract.
   */
  get demos(): Observable<DemoRegistry> {
    return this.load<DemoRegistry>('demo-registry.json');
  }

  /**
   * @description The showcase highlights (`showcase.json`).
   * @returns {Observable<ShowcaseHighlight[]>} Ordered highlight cards.
   */
  get showcase(): Observable<ShowcaseHighlight[]> {
    return this.load<ShowcaseHighlight[]>('showcase.json');
  }

  /**
   * @description The collected release news (`news.json`).
   * @returns {Observable<NewsItem[]>} Release entries, newest first.
   */
  get news(): Observable<NewsItem[]> {
    return this.load<NewsItem[]>('news.json');
  }

  /**
   * @description The reference applications (`apps.json`).
   * @returns {Observable<AppItem[]>} On-hold reference builds.
   */
  get apps(): Observable<AppItem[]> {
    return this.load<AppItem[]>('apps.json');
  }

  /**
   * @description The persona user stories (`user-stories.json`).
   * @returns {Observable<UserStoriesData>} Personas, seamless steps and stories.
   */
  get userStories(): Observable<UserStoriesData> {
    return this.load<UserStoriesData>('user-stories.json');
  }

  /**
   * @description Resolves the first value of an observable as a promise.
   * @template T The payload type of the source observable.
   * @param {Observable<T>} source - The source observable to read once.
   * @returns {Promise<T>} A promise resolving with the first emitted value.
   */
  first<T>(source: Observable<T>): Promise<T> {
    return firstValueFrom(source);
  }

  /**
   * @description The active content language, collapsed to `'en'` or `'pt'`.
   * @summary Reads the translation service's current (or default) language and
   * returns `'pt'` when it starts with `pt`, otherwise `'en'`.
   * @returns {string} The two-letter content language.
   */
  get lang(): string {
    return (this.translate.currentLang || this.translate.defaultLang || 'en_us').startsWith('pt')
      ? 'pt'
      : 'en';
  }

  /**
   * @description Resolves a possibly-localized value to a display string.
   * @summary Returns an empty string for `null`/`undefined`, passes a plain
   * string through unchanged, and otherwise picks the active language with an
   * `en` then `pt` then first-value fallback.
   * @param {LocalizedValue} value - The authored value to resolve.
   * @returns {string} The resolved display string.
   */
  locale(value: LocalizedValue): string {
    if (value == null) return '';
    if (typeof value === 'string') return value;
    return value[this.lang] || value['en'] || value['pt'] || Object.values(value)[0] || '';
  }

  /**
   * @description Filters excluded modules defensively, so a stale collector
   * output never leaks one onto a page.
   * @param {ModuleDoc[]} modules - The modules to filter.
   * @param {SiteConfig} site - The site config carrying the exclusion lists.
   * @returns {ModuleDoc[]} The modules whose names are not excluded.
   */
  filterModules(modules: ModuleDoc[], site: SiteConfig): ModuleDoc[] {
    const excluded = new Set([...(site.exclusions || []), ...(site.rosterExclusions || [])]);
    return modules.filter((m) => !excluded.has(m.name));
  }

  /**
   * @description Finds the manifest entry of a capture file.
   * @param {string} file - The capture file name.
   * @param {CaptureManifest} manifest - The capture manifest to search.
   * @returns {CaptureEntry | undefined} The matching entry, or `undefined`.
   */
  captureFor(file: string, manifest: CaptureManifest): CaptureEntry | undefined {
    return manifest.entries.find((entry) => entry.file === file);
  }

  /**
   * @description Resolves the localized caption of a capture file.
   * @param {string} file - The capture file name.
   * @param {SiteConfig} [site] - Optional site config carrying the captions.
   * @returns {string} The localized caption, or an empty string when absent.
   */
  caption(file: string, site?: SiteConfig): string {
    const value = site?.captureCaptions?.[file];
    if (value) return this.locale(value);
    return '';
  }

  /**
   * @description Builds the public URL of a capture file.
   * @param {string} file - The capture file name.
   * @returns {string} The `assets/brand/app/<file>` path.
   */
  capturePath(file: string): string {
    return `assets/brand/app/${file}`;
  }

  /**
   * @description Builds the i18n translation key of a capture status.
   * @param {string} status - The status token (for example `real`).
   * @returns {string} The `status.<status>` translation key.
   */
  statusKey(status: string): string {
    return `status.${status}`;
  }
}
