import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ContentService } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/FeaturesPageComponent
 * @description "Features" page: the vertical/horizontal/portability feature
 * cards, the persona cards and the positioning thesis.
 */

/**
 * @description Angular component rendering the feature and persona cards.
 * @summary All copy is translated through `ngx-translate`; the feature and persona
 * groups are derived from fixed key lists so a missing translation degrades to an
 * empty list instead of throwing. The document title is set via
 * {@link SeoService}.
 * @class
 * @example
 * <app-features-page></app-features-page>
 */
@Component({
  selector: 'app-features-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'positioning.category' | translate }}</span>
        <h1 class="mt-8">{{ 'features.title' | translate }}</h1>
        <p class="lead">{{ 'features.description' | translate }}</p>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container grid grid-3">
        @for (feature of featureCards(); track feature.title) {
          <article class="card">
            <h2 class="h4">{{ feature.title }}</h2>
            <p class="muted mt-8">{{ feature.description }}</p>
            <ul class="prose mt-16">
              @for (point of feature.points; track point) {
                <li>{{ point }}</li>
              }
            </ul>
          </article>
        }
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container">
        <span class="eyebrow">{{ 'personas.kicker' | translate }}</span>
        <h2 class="h2 mt-8">{{ 'personas.title' | translate }}</h2>
        <p class="lead mt-16">{{ 'personas.description' | translate }}</p>
        <div class="grid grid-2 mt-32">
          @for (persona of personas(); track persona.title) {
            <article class="card">
              <h3 class="h4">{{ persona.title }}</h3>
              <p class="muted mt-8">{{ persona.description }}</p>
              <ul class="prose mt-16">
                @for (point of persona.points; track point) {
                  <li>{{ point }}</li>
                }
              </ul>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container grid grid-2" style="align-items:center">
        <div>
          <h2 class="h2">{{ 'features.escape_title' | translate }}</h2>
          <p class="lead mt-16">{{ 'features.escape_description' | translate }}</p>
          <div class="row mt-32">
            <a class="btn" routerLink="/modules">{{ 'cta.explore_modules' | translate }}</a>
            <a class="btn btn--secondary" routerLink="/documentation">{{ 'cta.see_docs' | translate }}</a>
          </div>
        </div>
        <div class="card">
          <p class="eyebrow">{{ 'positioning.thesis' | translate }}</p>
          <p class="h3 mt-16">{{ 'positioning.one_liner' | translate }}</p>
          <p class="muted mt-16">{{ 'positioning.statement' | translate }}</p>
        </div>
      </div>
    </section>
  `,
})
export class FeaturesPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly translate = inject(TranslateService);
  private readonly seo = inject(SeoService);

  /**
   * @description Sets the page title.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('document.features');
  }

  /**
   * @description Builds the feature cards from the translation catalogs.
   * @returns {Object[]} One card (`title`, `description`, `points`) per
   * `vertical`, `horizontal` and `portability` feature.
   */
  featureCards(): { title: string; description: string; points: string[] }[] {
    return ['vertical', 'horizontal', 'portability'].map((key) => ({
      title: this.translate.instant(`features.${key}.title`),
      description: this.translate.instant(`features.${key}.description`),
      points: this.translate.instant(`features.${key}.points`) || [],
    }));
  }

  /**
   * @description Builds the persona cards from the translation catalogs.
   * @returns {Object[]} One card (`title`, `description`, `points`) per
   * `developers`, `tech_leads`, `enterprise` and `security` persona.
   */
  personas(): { title: string; description: string; points: string[] }[] {
    return ['developers', 'tech_leads', 'enterprise', 'security'].map((key) => ({
      title: this.translate.instant(`personas.${key}.title`),
      description: this.translate.instant(`personas.${key}.description`),
      points: this.translate.instant(`personas.${key}.points`) || [],
    }));
  }
}
