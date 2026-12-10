import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ContentService, SiteConfig } from '../services/content.service';
import { SeoService } from '../services/seo.service';

/**
 * @module app/pages/CommunityPageComponent
 * @description "Community" page: the Discord, GitHub and documentation entry
 * points for the decaf-ts community.
 */

/**
 * @description Angular component rendering the community entry points.
 * @summary Reads the site config for the Discord and GitHub URLs through
 * {@link ContentService} and renders the three discover cards. The document title
 * is set via {@link SeoService}.
 * @class
 * @example
 * <app-community-page></app-community-page>
 */
@Component({
  selector: 'app-community-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <header class="page-head">
      <div class="container">
        <span class="eyebrow">{{ 'community.kicker' | translate }}</span>
        <h1 class="mt-8">{{ 'community.title' | translate }}</h1>
        <p class="lead">{{ 'community.subtitle' | translate }}</p>
      </div>
    </header>
    <section class="section section--tight">
      <div class="container">
        <h2 class="h2">{{ 'community.discover' | translate }}</h2>
        <p class="lead mt-8">{{ 'community.discover_subtitle' | translate }}</p>
        <div class="grid grid-3 mt-32">
          <a class="card" [href]="site?.discord?.url" target="_blank" rel="noopener noreferrer">
            <h3 class="h4">{{ 'community.discord.title' | translate }}</h3>
            <p class="muted mt-8">{{ 'community.discord.description' | translate }}</p>
          </a>
          <a class="card" [href]="site?.github?.url" target="_blank" rel="noopener noreferrer">
            <h3 class="h4">{{ 'community.github.title' | translate }}</h3>
            <p class="muted mt-8">{{ 'community.github.description' | translate }}</p>
          </a>
          <a class="card" routerLink="/documentation">
            <h3 class="h4">{{ 'community.tutorials.title' | translate }}</h3>
            <p class="muted mt-8">{{ 'community.tutorials.description' | translate }}</p>
          </a>
        </div>
      </div>
    </section>
  `,
})
export class CommunityPageComponent implements OnInit {
  readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  /** @description The resolved site configuration, once loaded. */
  site?: SiteConfig;

  /**
   * @description Sets the page title and subscribes to the site stream.
   * @returns {void}
   */
  ngOnInit(): void {
    this.seo.set('community.document_title');
    this.content.site.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((site) => (this.site = site));
  }
}
