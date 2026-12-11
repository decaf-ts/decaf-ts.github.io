### Description

This repository is the decaf-ts framework presentation site. It publishes:

- the framework's value proposition, feature grid and supported platforms;
- the module catalogue and plugin catalogue, with documentation and repository links for every entry;
- a dedicated page per module (`/modules/:name`) with its grounded main APIs and one section per public export/submodule, each backed by a real source example;
- a dedicated integrations catalogue (`/integrations`) covering every public `@decaf-ts/integrations` entrypoint at a pinned HEAD;
- application showcases for the reference apps built on decaf-ts (`/apps`, `/apps/:id`), with honest evidence labels and real captures;
- getting-started and documentation entry points, showcase demos and user stories;
- license and enterprise plans, the community page, release news and the FAQ.

Page copy lives in the JSON assets and translation catalogues under `src/assets/`, so editorial updates do not require TypeScript changes. Module API and integration content is grounded from the sibling source trees by the build-time collectors and records gaps instead of inventing content. A rotating, module-scoped slogan fills the footer. The production build is a static bundle deployed to GitHub Pages.
