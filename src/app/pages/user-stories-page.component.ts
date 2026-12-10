import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { CaptureManifest, ContentService, SiteConfig, UserStoriesData } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/UserStoriesPageComponent
 * @description "User stories" page: the personas, the seamless-workflow steps and
 * the honest per-story capability/gap narratives with their captures.
 */

/**
 * @description Angular component rendering the persona user stories.
 * @summary Loads the site config, the `user-stories.json` data and the capture
 * manifest through {@link ContentService}; every story capture is resolved against
 * the manifest so only provenance-labelled screenshots render. The document title
 * is set via {@link SeoService}.
 * @class
 * @example
 * <app-user-stories-page></app-user-stories-page>
 */
@Component({
  selector: 'app-user-stories-page',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'showcase.kicker' | translate }}</span>
        <h1 class="mt-8">{{ content.locale(site?.uiText?.storiesTitle) }}</h1>
        <p class="lead">{{ content.locale(site?.uiText?.storiesSubtitle) }}</p>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container">
        <h2 class="h2">{{ content.locale(site?.uiText?.personasTitle) }}</h2>
        <p class="lead mt-8">{{ content.locale(site?.uiText?.personasBody) }}</p>
        <div class="grid grid-4 mt-32">
          @for (persona of data?.personas; track $index) {
            <article class="card">
              <h3 class="h4">{{ content.locale(persona.name) }}</h3>
              <p class="muted mt-8">{{ content.locale(persona.detail) }}</p>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container">
        <h2 class="h2">{{ content.locale(site?.uiText?.seamlessTitle) }}</h2>
        <ol class="prose mt-16">
          @for (step of data?.seamless; track $index) {
            <li>{{ content.locale(step) }}</li>
          }
        </ol>
      </div>
    </section>

    <section class="section">
      <div class="container stack">
        @for (story of data?.stories; track story.id) {
          <article class="card">
            <div class="between wrap">
              <div>
                <span class="mono faint">{{ story.id }}</span>
                <h2 class="h3 mt-8">{{ content.locale(story.title) }}</h2>
              </div>
              <span class="badge" [class.badge--real]="story.status === 'real'" [class.badge--partial]="story.status === 'partial'" [class.badge--illustrative]="story.status === 'illustrative'">
                {{ content.locale(site?.labels?.status?.[story.status]) }}
              </span>
            </div>
            <p class="lead mt-16">{{ content.locale(story.summary) }}</p>
            <div class="grid grid-2 mt-24">
              <div>
                <h3 class="eyebrow">{{ content.locale(site?.uiText?.storyDoes) }}</h3>
                <ul class="prose mt-8">
                  @for (entry of story.does; track $index) {
                    <li>{{ content.locale(entry) }}</li>
                  }
                </ul>
              </div>
              <div>
                @if (story.gap) {
                  <h3 class="eyebrow">{{ content.locale(site?.uiText?.storyGapTitle) }}</h3>
                  <p class="muted mt-8">{{ content.locale(story.gap) }}</p>
                }
                @if (story.next) {
                  <h3 class="eyebrow mt-16">{{ content.locale(site?.uiText?.storyNext) }}</h3>
                  <p class="muted mt-8">{{ content.locale(story.next) }}</p>
                }
              </div>
            </div>
            @if (story.captures.length) {
              <h3 class="eyebrow mt-24">{{ content.locale(site?.uiText?.capturesTitle) }}</h3>
              <div class="grid grid-3 mt-16">
                @for (file of story.captures; track file) {
                  @if (capture(file); as shot) {
                    <figure class="capture">
                      <img [src]="content.capturePath(file)" [alt]="shot.screen" width="1440" height="900" />
                      <figcaption class="capture__caption">
                        <span>{{ content.caption(file, site) }}</span>
                        <span class="status" [class]="'status status--' + shot.status">{{ content.locale(site?.labels?.status?.[shot.status]) }}</span>
                      </figcaption>
                    </figure>
                  }
                }
              </div>
            }
          </article>
        }
      </div>
    </section>
  `,
})
export class UserStoriesPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;
  /** @description The user-stories data, once loaded. */
  data?: UserStoriesData;
  /** @description The capture manifest used to resolve story screenshots. */
  manifest?: CaptureManifest;

  /**
   * @description Sets the site title and subscribes to the site, stories and
   * captures streams.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('meta.site_title');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
    this.content.userStories.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => (this.data = data));
    this.content.captures.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((manifest) => (this.manifest = manifest));
  }

  /**
   * @description Resolves a capture file against the loaded manifest.
   * @param {string} file - The capture file name referenced by a story.
   * @returns {CaptureEntry | undefined} The manifest entry, or `undefined` when the
   * manifest is not loaded or the file is unknown.
   */
  capture(file: string) {
    return this.manifest ? this.content.captureFor(file, this.manifest) : undefined;
  }
}
