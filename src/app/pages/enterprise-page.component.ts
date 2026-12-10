import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ContentService, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/EnterprisePageComponent
 * @description "Enterprise" page: the commercial value proposition, the pilot
 * steps and the mailto contact form.
 */

/**
 * @description Angular component rendering the enterprise page.
 * @summary Loads the site config for the contact endpoint and UI labels, derives
 * the value cards and pilot steps from the translation catalogs, and submits the
 * contact form by composing a `mailto:` link (no backend is required). The
 * document title is set via {@link SeoService}.
 * @class
 * @example
 * <app-enterprise-page></app-enterprise-page>
 */
@Component({
  selector: 'app-enterprise-page',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'enterprise.kicker' | translate }}</span>
        <h1 class="mt-8">{{ 'enterprise.title' | translate }}</h1>
        <p class="lead">{{ 'enterprise.subtitle' | translate }}</p>
      </div>
    </header>

    <section class="section section--tight">
      <div class="container">
        <h2 class="h2">{{ 'enterprise.value_title' | translate }}</h2>
        <div class="grid grid-2 mt-32">
          @for (value of values(); track value.title) {
            <article class="card">
              <h3 class="h4">{{ value.title }}</h3>
              <p class="muted mt-8">{{ value.description }}</p>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section section--subtle">
      <div class="container grid grid-2" style="align-items:start">
        <div>
          <h2 class="h2">{{ 'enterprise.pilot_title' | translate }}</h2>
          <p class="lead mt-16">{{ 'enterprise.pilot_description' | translate }}</p>
          <ol class="prose mt-24">
            @for (step of pilotSteps(); track $index) {
              <li>{{ step }}</li>
            }
          </ol>
        </div>
        <div id="contact">
          <h2 class="h3">{{ 'enterprise.contact_title' | translate }}</h2>
          <p class="muted mt-8">{{ 'enterprise.contact_description' | translate }}</p>
          <form class="form mt-24" (submit)="submit($event)">
            <div>
              <label for="contact-name">{{ content.locale(site?.uiText?.name) }}</label>
              <input id="contact-name" name="name" required autocomplete="name" />
            </div>
            <div>
              <label for="contact-email">{{ content.locale(site?.uiText?.email) }}</label>
              <input id="contact-email" name="email" type="email" required autocomplete="email" />
            </div>
            <div>
              <label for="contact-company">{{ content.locale(site?.uiText?.company) }}</label>
              <input id="contact-company" name="company" autocomplete="organization" />
            </div>
            <div>
              <label for="contact-message">{{ content.locale(site?.uiText?.message) }}</label>
              <textarea id="contact-message" name="message" required></textarea>
            </div>
            <div class="row">
              <button class="btn" type="submit">{{ content.locale(site?.uiText?.send) }}</button>
              <span class="form__note">{{ content.locale(site?.uiText?.mailtoFallback) }}</span>
            </div>
          </form>
        </div>
      </div>
    </section>
  `,
})
export class EnterprisePageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly translate = inject(TranslateService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;

  /**
   * @description Sets the page title and subscribes to the site stream.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('document.enterprise');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
  }

  /**
   * @description Reads the translated enterprise value cards.
   * @returns {Object[]} The value cards (`title`, `description`), or an empty
   * array when the translation is not an array.
   */
  values(): { title: string; description: string }[] {
    const values = this.translate.instant('enterprise.values');
    return Array.isArray(values) ? values : [];
  }

  /**
   * @description Reads the translated pilot steps.
   * @returns {string[]} The ordered pilot steps, or an empty array when the
   * translation is not an array.
   */
  pilotSteps(): string[] {
    const steps = this.translate.instant('enterprise.pilot_steps');
    return Array.isArray(steps) ? steps : [];
  }

  /**
   * @description Submits the contact form by opening a prefilled `mailto:` link.
   * @summary Prevents the default form submission, serializes the `name`, `email`,
   * `company` and `message` fields into a plain-text body, and navigates to the
   * contact address from the site config (falling back to `hello@decaf-ts.dev`).
   * @param {Event} event - The form submit event.
   * @returns {void}
   */
  submit(event: Event): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const data = new FormData(form);
    const body = ['name', 'email', 'company', 'message']
      .map((key) => `${key}: ${data.get(key) || ''}`)
      .join('\n');
    const email = this.site?.contact?.email || 'hello@decaf-ts.dev';
    const subject = encodeURIComponent('decaf-ts enterprise pilot');
    window.location.href = `mailto:${email}?subject=${subject}&body=${encodeURIComponent(body)}`;
  }
}
