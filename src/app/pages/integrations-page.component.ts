import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { CodeBlockComponent } from '../components/code-block/code-block.component';
import {
  ContentService,
  IntegrationCategory,
  IntegrationEntry,
  IntegrationsData,
  LocalizedValue,
} from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/IntegrationsPageComponent
 * @description Dedicated rev-5 "Integrations" page: the complete, individually
 * showcased catalogue of every `@decaf-ts/integrations` public entrypoint at the
 * pinned HEAD, grouped into readable categories.
 */

/**
 * @description Angular component rendering the grounded integrations catalogue.
 * @summary Loads `assets/data/integrations.json` through {@link ContentService}
 * and groups every integration under its readable category. Each integration is
 * one same-depth subsection with a grounded description, its real exported key
 * APIs, a syntax-highlighted example with its outcome line, pinned GitHub/JSDoc
 * links and a source citation. An honest gap register is rendered at the end for
 * anything that could not be fully grounded at HEAD. The page title is set via
 * {@link SeoService}.
 * @class
 * @example
 * <app-integrations-page></app-integrations-page>
 */
@Component({
  selector: 'app-integrations-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe, CodeBlockComponent],
  template: `
    @if (data) {
      <header class="page-head">
        <div class="container">
          <a class="link" routerLink="/modules">← {{ 'nav.modules' | translate }}</a>
          <div class="mt-24">
            <span class="eyebrow">{{ 'integrations.kicker' | translate }}</span>
            <h1 class="mt-8">{{ 'integrations.title' | translate }}</h1>
          </div>
          <p class="lead">{{ 'integrations.subtitle' | translate }}</p>
          <div class="row mt-24 wrap">
            <span class="chip">{{ data.integrationCount }} {{ 'integrations.integrations_count' | translate }}</span>
            <span class="chip">{{ data.categories.length }} {{ 'integrations.categories_count' | translate }}</span>
            <span class="chip">{{ data.version }}</span>
            <span class="chip">{{ 'integrations.source_revision' | translate }} {{ data.commit }}</span>
          </div>
        </div>
      </header>

      <section class="section section--tight">
        <div class="container">
          <nav class="export-index" [attr.aria-label]="'integrations.jump' | translate">
            <span class="sr-only">{{ 'integrations.jump' | translate }}</span>
            @for (cat of data.categories; track cat.id) {
              <a class="chip" [href]="'#cat-' + cat.id">{{ text(cat.title) }}</a>
            }
          </nav>
        </div>
      </section>

      @for (group of groups; track group.category.id) {
        <section class="section api-section" [id]="'cat-' + group.category.id">
          <div class="container">
            <span class="eyebrow">{{ text(group.category.title) }}</span>
            <h2 class="h2 mt-8">{{ text(group.category.title) }}</h2>
            <p class="lead api-intro mt-16">{{ text(group.category.blurb) }}</p>

            <nav class="export-index" [attr.aria-label]="'integrations.jump' | translate">
              @for (item of group.entries; track item.id) {
                <a class="chip" [href]="'#' + anchor(item)">{{ item.name }}</a>
              }
            </nav>

            @for (item of group.entries; track item.id) {
              <article class="api-item" [id]="anchor(item)">
                <div class="api-item__head">
                  <div>
                    <h3 class="api-item__name">{{ item.name }}</h3>
                    <p class="api-item__path mt-8">{{ item.importPath }}</p>
                    @if (item.subpaths.length > 1) {
                      <p class="api-item__path mt-8">
                        {{ 'integrations.alias' | translate }}:
                        @for (sub of item.subpaths; track sub) {
                          <span class="mono">{{ sub }}</span>@if (!$last) {<span>, </span>}
                        }
                      </p>
                    }
                  </div>
                  <span class="api-source">{{ item.source }}</span>
                </div>

                <div class="api-item__grid">
                  <div>
                    <p class="api-item__desc">{{ text(item.description) }}</p>

                    @if (item.keyApis.length) {
                      <div class="api-item__meta">
                        <span class="api-source">{{ 'integrations.key_apis' | translate }}:</span>
                        @for (api of item.keyApis; track api) {
                          <span class="chip api-chip">{{ api }}</span>
                        }
                      </div>
                    }

                    @if (item.whatThisDoes) {
                      <div class="what-does">
                        <span class="what-does__label">{{ 'integrations.what_does' | translate }}</span>
                        <p>{{ text(item.whatThisDoes) }}</p>
                      </div>
                    }

                    <div class="module-detail__links">
                      <a class="link" [href]="item.github" target="_blank" rel="noopener noreferrer">{{
                        'integrations.view_github' | translate
                      }}</a>
                      <a class="link" [href]="item.docs" target="_blank" rel="noopener noreferrer">{{
                        'integrations.view_docs' | translate
                      }}</a>
                    </div>
                  </div>

                  @if (item.example) {
                    <app-code-block
                      [code]="item.example"
                      [lang]="item.lang || 'ts'"
                      [title]="item.name"
                      [ariaLabel]="item.name + ' — ' + ('integrations.example' | translate)"
                    ></app-code-block>
                  } @else {
                    <p class="api-empty">{{ 'integrations.import_only' | translate }}</p>
                  }
                </div>
              </article>
            }
          </div>
        </section>
      }

      <section class="section section--subtle api-section" id="gap-register">
        <div class="container">
          <span class="eyebrow">{{ 'integrations.gap_title' | translate }}</span>
          <h2 class="h2 mt-8">{{ 'integrations.gap_title' | translate }}</h2>
          <p class="lead api-intro mt-16">{{ 'integrations.gap_lead' | translate }}</p>

          @if (data.gaps.length) {
            <div class="gap-list">
              @for (gap of data.gaps; track gap.id) {
                <article class="gap-item">
                  <div class="gap-item__head">
                    <h3 class="gap-item__name">{{ gap.name }}</h3>
                    <span class="api-source">{{ gap.subpath }}</span>
                  </div>
                  <p class="api-item__desc">{{ text(gap.reason) }}</p>
                </article>
              }
            </div>
          } @else {
            <p class="muted">{{ 'integrations.gap_empty' | translate }}</p>
          }
        </div>
      </section>
    } @else {
      <section class="section">
        <div class="container">
          <p class="muted">{{ 'integrations.kicker' | translate }}</p>
        </div>
      </section>
    }
  `,
})
export class IntegrationsPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);

  /** @description The loaded integrations catalogue, once available. */
  data?: IntegrationsData;

  /** @description Categories paired with their integrations, in catalogue order. */
  groups: { category: IntegrationCategory; entries: IntegrationEntry[] }[] = [];

  /**
   * @description Sets the page title and subscribes to the integrations stream.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('document.integrations');
    this.content.integrations.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => {
      this.data = data;
      this.groups = (data.categories || [])
        .map((category) => ({
          category,
          entries: (data.integrations || []).filter((item) => item.category === category.id),
        }))
        .filter((group) => group.entries.length > 0);
    });
  }

  /**
   * @description Resolves a localized catalogue value to the display string.
   * @param {LocalizedValue} value - The authored value to resolve.
   * @returns {string} The resolved string.
   */
  text(value: LocalizedValue): string {
    return this.content.locale(value);
  }

  /**
   * @description Builds the stable in-page anchor of an integration.
   * @param {IntegrationEntry} item - The integration to anchor.
   * @returns {string} The `int-<id>` anchor.
   */
  anchor(item: IntegrationEntry): string {
    return `int-${item.id}`;
  }
}
