import { Routes } from '@angular/router';

/**
 * @module app/app.routes
 * @description Route table of the rev-4 site: every page is a standalone
 * component lazy-loaded under the {@link WebAppLayoutComponent} shell.
 */

/**
 * @description The application route table.
 * @summary All routes are children of the single `WebAppLayoutComponent` shell, so
 * the navigation and footer persist across navigation. Each page is loaded lazily
 * via `loadComponent`; the aliases `docs`/`pricing` redirect to `documentation`/
 * `license`, and the final wildcard renders `NotFoundPageComponent`.
 * @constant
 * @type {Routes}
 * @memberOf module:app/app.routes
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/web-app-layout/web-app-layout.component').then((m) => m.WebAppLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/home-page.component').then((m) => m.HomePageComponent),
      },
      {
        path: 'features',
        loadComponent: () => import('./pages/features-page.component').then((m) => m.FeaturesPageComponent),
      },
      {
        path: 'modules',
        loadComponent: () => import('./pages/modules-page.component').then((m) => m.ModulesPageComponent),
      },
      {
        path: 'integrations',
        loadComponent: () =>
          import('./pages/integrations-page.component').then((m) => m.IntegrationsPageComponent),
      },
      { path: 'modules/integrations', redirectTo: 'integrations', pathMatch: 'full' },
      {
        path: 'modules/:name',
        loadComponent: () =>
          import('./pages/module-detail-page.component').then((m) => m.ModuleDetailPageComponent),
      },
      {
        path: 'plugins',
        loadComponent: () => import('./pages/plugins-page.component').then((m) => m.PluginsPageComponent),
      },
      {
        path: 'documentation',
        loadComponent: () => import('./pages/docs-page.component').then((m) => m.DocsPageComponent),
      },
      { path: 'docs', redirectTo: 'documentation' },
      {
        path: 'showcase',
        loadComponent: () => import('./pages/showcase-page.component').then((m) => m.ShowcasePageComponent),
      },
      {
        path: 'user-stories',
        loadComponent: () =>
          import('./pages/user-stories-page.component').then((m) => m.UserStoriesPageComponent),
      },
      {
        path: 'license',
        loadComponent: () => import('./pages/license-page.component').then((m) => m.LicensePageComponent),
      },
      { path: 'pricing', redirectTo: 'license' },
      {
        path: 'enterprise',
        loadComponent: () => import('./pages/enterprise-page.component').then((m) => m.EnterprisePageComponent),
      },
      {
        path: 'news',
        loadComponent: () => import('./pages/news-page.component').then((m) => m.NewsPageComponent),
      },
      {
        path: 'community',
        loadComponent: () => import('./pages/community-page.component').then((m) => m.CommunityPageComponent),
      },
      {
        path: 'apps',
        loadComponent: () => import('./pages/apps-page.component').then((m) => m.AppsPageComponent),
      },
      {
        path: 'apps/:id',
        loadComponent: () =>
          import('./pages/app-detail-page.component').then((m) => m.AppDetailPageComponent),
      },
      {
        path: 'faq',
        loadComponent: () => import('./pages/faq-page.component').then((m) => m.FaqPageComponent),
      },
      {
        path: '**',
        loadComponent: () => import('./pages/not-found-page.component').then((m) => m.NotFoundPageComponent),
      },
    ],
  },
];
