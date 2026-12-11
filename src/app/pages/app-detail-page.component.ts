import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { MarkdownPipe } from '../components/markdown.pipe';
import {
  AppCapture,
  AppItem,
  CaptureEntry,
  ContentService,
  LocalizedValue,
  ModuleDoc,
  SiteConfig,
} from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/AppDetailPageComponent
 * @description Dedicated rev-5 application showcase page (`/apps/:id`).
 * @summary Renders one reference application as a full showcase: overview,
 * grounded capabilities with honest evidence labels, real usage workflows, the
 * decaf modules it builds on, and its real captures (or an explicit gap state
 * when no capture exists). Data comes from `assets/data/apps.json` and the
 * provenance-labelled `assets/data/screenshots.json` manifest.
 */

/**
 * @description Angular component rendering one application showcase.
 * @class
 * @example
 * <app-app-detail-page></app-app-detail-page>
 */
@Component({
  selector: 'app-app-detail-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe, MarkdownPipe],
  templateUrl: './app-detail-page.component.html',
  styleUrl: './app-detail-page.component.scss',
})
export class AppDetailPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);

  /** @description The application being showcased. */
  app?: AppItem;
  /** @description The resolved site configuration. */
  site?: SiteConfig;
  /** @description The capture provenance manifest. */
  captures: CaptureEntry[] = [];
  /** @description Names of the modules that have a dedicated detail page. */
  roster = new Set<string>();
  private apps: AppItem[] = [];
  private id = '';

  /**
   * @description Subscribes to the apps, site, capture and module streams and
   * resolves the app for the active route id.
   * @returns {void}
   */
  ngOnInit(): void {
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.content.captures
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((manifest) => (this.captures = manifest?.entries || []));
    this.content.modules
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((modules: ModuleDoc[]) => {
        this.roster = new Set((modules || []).map((mod) => mod.name));
        this.resolve();
      });
    this.content.apps.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((apps) => {
      this.apps = apps || [];
      this.resolve();
    });
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.id = params.get('id') || '';
      this.resolve();
    });
  }

  /** @description The evidence status of the app, defaulting to `partial`. */
  get evidenceStatus(): 'real' | 'partial' | 'illustrative' | 'gap' {
    return this.app?.evidenceStatus || 'partial';
  }

  /**
   * @description Resolves a localized value to its display string.
   * @param {LocalizedValue} value - The authored value.
   * @returns {string} The resolved string.
   */
  text(value: LocalizedValue): string {
    return this.content.locale(value);
  }

  /**
   * @description The localized label of an evidence/status token.
   * @param {string} status - The `real`/`partial`/`illustrative`/`gap` token.
   * @returns {string} The localized label.
   */
  statusLabel(status: string): string {
    const label = this.site?.labels?.status?.[status];
    return this.content.locale(label) || status;
  }

  /**
   * @description The provenance entry of a capture file.
   * @param {AppCapture} capture - The app capture reference.
   * @returns {CaptureEntry|undefined} The matching manifest entry.
   */
  captureEntry(capture: AppCapture): CaptureEntry | undefined {
    return this.captures.find((entry) => entry.file === capture.file);
  }

  /**
   * @description The evidence status of a capture (app-local then manifest).
   * @param {AppCapture} capture - The app capture reference.
   * @returns {string} The status token.
   */
  captureStatus(capture: AppCapture): string {
    return capture.status || this.captureEntry(capture)?.status || 'partial';
  }

  /**
   * @description The localized caption/note of a capture.
   * @param {AppCapture} capture - The app capture reference.
   * @returns {string} The note, else the manifest screen, else the file name.
   */
  captureCaption(capture: AppCapture): string {
    const note = this.text(capture.note);
    if (note) return note;
    return this.captureEntry(capture)?.screen || capture.file;
  }

  /**
   * @description The public path of a capture image.
   * @param {AppCapture} capture - The app capture reference.
   * @returns {string} The `assets/brand/app/<file>` path.
   */
  capturePath(capture: AppCapture): string {
    return this.content.capturePath(capture.file);
  }

  /**
   * @description Whether a module name has a dedicated detail page.
   * @param {string} name - The module name.
   * @returns {boolean} `true` when the module is on the roster.
   */
  hasModule(name: string): boolean {
    return this.roster.has(name);
  }

  private resolve(): void {
    if (!this.id || !this.apps.length) return;
    this.app = this.apps.find((app) => app.id === this.id);
    if (!this.app) return;
    this.seo.set('document.app', { app: this.app.name });
  }
}
