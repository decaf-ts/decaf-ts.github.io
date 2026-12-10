# SAA-3399 — actual-application screenshot set (SAA-3395 UI/UX rev 4)

Real-application screenshots for the SAA-3395 rev-4 report. No application source was
modified; no website mockups, annotations, callouts or captions are baked into any image.

- Revision pin: `5d237cdefad18ffa7d6779c9125081374c4044ee` (`/workspaces/decaf-ts` HEAD)
- Manifest: `screenshot-manifest.json` (per-file route/component, viewport, data source,
  status, readiness selector, console-error count, description)
- Result: **16 / 16 captured — 14 real, 2 partial, 0 gap** (see manifest `counts`)
- Repro assets: `repro/` (capture scripts + preview app source; `/tmp` is not required to
  read them)

## What is in the set

| # | File | Source | Status |
|---|------|--------|--------|
| 01 | `01-chat-rich.png` | Harness Studio client | real |
| 02 | `02-workspace-picker.png` | Harness Studio client | real |
| 03 | `03-sessions-workspaces.png` | Harness Studio client | partial¹ |
| 04 | `04-plugins.png` | Harness Studio client | real |
| 05 | `05-settings.png` | Harness Studio client | real |
| 06 | `06-terminal.png` | Harness Studio client | real |
| 07 | `07-chat-mobile.png` | Harness Studio client (390×844) | real |
| 08 | `08-kanban-mobile.png` | `HarnessBoardPage` (390×844) | real |
| 09 | `09-kanban-board.png` | `HarnessBoardPage` | real |
| 10 | `10-kanban-assign.png` | `HarnessBoardPage` (selected task) | partial² |
| 11 | `11-agent-library.png` | `HarnessAgentLibrary` | real |
| 12 | `12-agent-editor.png` | `HarnessAgentEditor` + `HarnessAgentTestBench` | real |
| 13 | `13-workflow-canvas.png` | `HarnessWorkflowCanvas` + `HarnessBlockPalette` | real |
| 14 | `14-node-config.png` | `HarnessBlockInspector` (agent block) | real |
| 15 | `15-node-io.png` | `GraphIoViewerComponent` (inspection split: Inputs \| Outputs) | real |
| 16 | `16-workspaces.png` | `HarnessWorkspacesPage` | real |

¹ The shell renders 4 concurrent sessions, but the per-session meta label is the model, not
a workspace label (no such shipped affordance); the active workspace is shown in the
workspace sidebar. ² The board component has no assignment UI and does not render
`TaskView.assignee`; only the selected-task bar (title/status/transition actions) is shown.

## Environment facts at capture time (2026-12-10)

- The harness API server still fails to boot (`Nest ExceptionsZone` exit 1 after
  `Generated 13 controllers`) while SAA-3231 mutates the client/plugins.
- `harness/dist/client/browser` is not built; an in-repo `ng build` fails to resolve
  `@angular/cdk/drag-drop` from the vendored `@decaf-ts/for-angular` copy.
- Therefore the live Studio surfaces (01–07) were captured from a **real built harness
  Studio client snapshot** (`/tmp/m5-client-3400`, the same Angular client bundle) served
  statically and driven with deterministic Playwright fixtures. This is the real app
  chrome, not a mock; only the REST/SSE responses are fixtures. No parity PNGs were reused.

## Pipeline A — Harness Studio client (01–07)

`repro/capture-app.mjs`:
1. Serves a built harness client statically (`UI3395_CLIENT_ROOT`).
2. Installs Playwright API/SSE fixtures (`page.route` for `**/harness-api/**` + a synthetic
   `fetch` for `/events/stream` and `/sessions/:id/stream`): 4 sessions, 3 workspaces,
   a two-turn durable conversation with a tool call, plugins, settings, terminal PTY and a
   pending approval.
3. Captures chat (1440×900), workspace picker, 4-session sidebar, plugins, settings,
   terminal, and mobile chat (390×844). Each shot asserts expected DOM text first;
   console/page errors must be 0.

Reproduce:

```sh
# a built client bundle is required; point the var at one, e.g. the snapshot used here
export UI3395_CLIENT_ROOT=/tmp/m5-client-3400      # or <harness>/dist/client/browser
export PLAYWRIGHT_BROWSERS_PATH=/paperclip/.cache/ms-playwright
node repro/capture-app.mjs                          # -> /tmp/ui3395/out/app/*.png
```

Outline of `repro/capture-app.mjs` is unchanged from the run; edit `OUT`/ports if needed.

## Pipeline B — harness-ui preview (08–16)

`repro/preview/` is a throwaway Angular app (Angular `@angular/build:application`) modeled
on `for-angular/.ui3296`. It imports the real components from
`@decaf-ts/for-angular/harness-ui` (built `for-angular/dist/lib`) and
`GraphIoViewerComponent` from `@decaf-ts/for-angular/diagrams`, provides a
`FakeHarnessApi extends HarnessUiApi` returning `of()` fixtures (no HTTP, no fixture HTML),
and a `TranslateService` stub with the harness-ui English labels. `?screen=board|agents|editor|workflow|workspaces|graphio`.

Reproduce:

```sh
# 1) node_modules: reuse for-angular's, map @decaf-ts/for-angular -> for-angular/dist/lib
mkdir -p repro/preview/node_modules/@decaf-ts
ln -s /workspaces/decaf-ts/for-angular/node_modules/@angular repro/preview/node_modules/@angular
ln -s /workspaces/decaf-ts/for-angular/node_modules/@ngx-translate repro/preview/node_modules/@ngx-translate
ln -s /workspaces/decaf-ts/for-angular/node_modules/rxjs repro/preview/node_modules/rxjs
ln -s /workspaces/decaf-ts/for-angular/node_modules/zone.js repro/preview/node_modules/zone.js
ln -s /workspaces/decaf-ts/for-angular/node_modules/tslib repro/preview/node_modules/tslib
for d in /workspaces/decaf-ts/for-angular/node_modules/@decaf-ts/*; do \
  ln -s "$d" "repro/preview/node_modules/@decaf-ts/$(basename "$d")"; done
ln -s /workspaces/decaf-ts/for-angular/dist/lib repro/preview/node_modules/@decaf-ts/for-angular

# 2) build
cd repro/preview && /workspaces/decaf-ts/for-angular/node_modules/.bin/ng build --configuration development

# 3) capture (expects the build at /tmp/ui3395/preview/dist/browser)
mkdir -p /tmp/ui3395/preview && cp -r dist/browser /tmp/ui3395/preview/dist/ 2>/dev/null || true
export PLAYWRIGHT_BROWSERS_PATH=/paperclip/.cache/ms-playwright
node ../capture-ui.mjs                              # -> /tmp/ui3395/out/preview/*.png
```

`repro/preview/tsconfig.app.json` extends `/workspaces/decaf-ts/for-angular/tsconfig.json`.

## Verification

- Every capture asserted DOM text (headings/labels/keys) before the screenshot; none is
  blank and none shows an error overlay/stack trace.
- Console error count and page error count are 0 on every screen (recorded per entry in the
  manifest).
- Viewports: 1440×900 at deviceScaleFactor 1, light; mobile captures at 390×844.
- `git -C web-page status --porcelain` is empty; no application source files changed by this
  issue (all writes are under `artifacts/saa-3395/`, which is gitignored).

## Known capability gaps (do not fake)

SharePoint ingestion, RAG product flow, and expose-model are not implemented and are not
screenshotted. Kanban assignment has no UI (manifest entry 10). The report's gap section
should describe these per the parent SAA-3395 capability register.
