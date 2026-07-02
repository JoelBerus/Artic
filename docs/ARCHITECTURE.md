# Artic Architecture

Artic is a desktop (Electron) visual editor + AI-first IDE that runs a user's real React app and writes visual edits back to their source code. This document is the canonical technical design. Decisions with alternatives are recorded in [adr/](adr/).

## 1. Process model

```
┌─────────────────────────────────────────────────────────────────┐
│ Electron main process                                           │
│  • Window manager (multi-window, detachable panels)             │
│  • DevServerManager (node-pty → user's `dev` script)            │
│  • Canonical editor state (synced to renderers via IPC)         │
│  • Git service (simple-git) · FS service · CDP debugger         │
│  • AI runtime (Claude Agent SDK subprocess / AI SDK tool loop)  │
└──────┬──────────────────────────────┬───────────────────────────┘
       │ typed IPC (packages/protocol)│
┌──────▼───────────────┐   ┌──────────▼──────────────────────────┐
│ Renderer (editor UI) │   │ WebContentsView (preview)           │
│  React + Dockview    │   │  user's app @ http://localhost:PORT │
│  overlay layer       │   │  + @artic/bridge client (injected   │
│  panels, chat, git   │   │    at build time by bundler plugin) │
└──────────────────────┘   └─────────────────────────────────────┘
                                      ▲
                                      │ real dev server + HMR
                           ┌──────────┴─────────┐
                           │ user's project     │
                           │ (untouched layout, │
                           │  + @artic plugin)  │
                           └────────────────────┘
```

Key properties:

- **The preview is the user's real dev server.** HMR, routing, data fetching all behave exactly as in their normal workflow. Artic never re-implements rendering.
- **`packages/core` never imports Electron or Node APIs directly.** It receives injected interfaces (`FileSystem`, `ProcessRunner`, `Terminal`, `GitBackend`). Electron main implements them today; a web backend/WebContainer could tomorrow (ADR-0001).
- **`packages/protocol` is the single source of truth** for editor↔bridge messages and main↔renderer IPC, validated with zod and versioned (see [BRIDGE_PROTOCOL.md](BRIDGE_PROTOCOL.md)).

## 2. Element identification (DOM → source)

Primary mechanism (ADR-0002): a **Babel plugin** (`@artic/bridge/plugins/babel`) injects `data-artic-id="<hash>"` on every `JSXOpeningElement`. The hash keys into a **sidecar map** `{ file, line, col, componentName }` generated at build time and served by the bundler plugin. Rationale:

- React 19 removed `fiber._debugSource`, so fiber-based location is a dead end as a primary path.
- IDs in the DOM stay small; the map lives outside HTML; IDs are stable across trivial re-renders.

Per-bundler adapters (`packages/bridge/plugins/`):

| Bundler | Instrumentation | Client injection |
|---|---|---|
| Vite | Babel plugin via `@vitejs/plugin-react` `babel.plugins` | `transformIndexHtml` + WS endpoint |
| Next.js | `withArtic(nextConfig)` wrapper; SWC plugin (wasm) later, Babel fallback first | dev middleware / `_document` script |
| CRA / webpack | Babel config append (craco or override) | `HtmlWebpackPlugin` hook |
| Anything else | — | Fallback: inject bridge client from Electron (`webContents` preload) — keeps fiber inspection, loses stable IDs |

Bundler detection (`packages/core/project`): read `package.json` deps + scripts, presence of `next.config.*` > `vite.config.*` > `craco.config.*` > `webpack.config.*`. `artic setup` (CLI or in-app button) applies the config codemod with recast and adds `@artic/bridge` to devDependencies.

**Fiber is still used — but only for live data**: the bridge client uses [bippy](https://github.com/aidenybai/bippy) to walk the fiber tree for live props, component ownership, and the layers-panel tree. `_debugSource` serves as a location fallback on React ≤ 18 projects without instrumentation.

## 3. Bridge client (runs inside the user's app)

`@artic/bridge/client` is a small script injected into the preview page:

- Reports hover/selection candidates: `data-artic-id`, `getBoundingClientRect`, summarized computed styles, box model.
- Walks fibers for the component tree and live props.
- Observes layout changes (ResizeObserver/MutationObserver, throttled).
- Optional console proxy.
- **It never draws the selection overlay.** The editor renders handles/measurements in its own layer above the `WebContentsView` — immune to the user app's CSS/z-index and to app crashes.

Transport: `postMessage` through the webview preload → IPC (primary), WebSocket to the bundler plugin (secondary; used for HMR coordination and future web target). All messages typed in `packages/protocol`.

## 4. Write-back (source editing)

Flow: `click → data-artic-id → sidecar map → {file,line,col} → parse AST → locate JSXElement by loc → edit → write → HMR → re-tag`.

- **Parser/printer: recast + @babel/parser** (jsx + typescript plugins). Recast preserves formatting of untouched code — clean diffs are a core product promise (ADR-0003). `@babel/traverse` for analysis; ts-morph only for import/type resolution edge cases.
- **AST cache** per file, invalidated by a chokidar watcher.
- **Style strategy** (detected per project, configurable in `.artic/config.json`):
  1. **Tailwind (primary)**: edit `className` — merge via tailwind-merge; CSS-property→class mapping resolved against the user's config (`resolveConfig`) so custom tokens work (ADR-0007).
  2. **CSS / CSS Modules / styled-components**: Phase 5 (postcss / template-literal edits).
  3. **Inline `style`**: universal fallback.
- **Perceived latency ~0**: changes apply immediately as a live CSS override in the DOM; the AST write-back is debounced (~300 ms); HMR reconciles and the override is dropped.
- **Undo/redo**: command stack in `core/engine`; every command carries its inverse AST edit.
- **Ambiguity handling**: an element rendered N times edits the definition — the UI says so and offers "Create variant". A computed `className` gets wrapped: `cn(expr, "new-classes")`. When write-back would be a guess, the panel degrades to explicit read-only with "open code".

### Create component / variant

- **Create component**: extract the selected JSXElement to `src/components/<Name>.tsx`; free identifiers become props (via `@babel/traverse` scope analysis); respects detected conventions (barrel files, folder-per-component, tsconfig `paths` aliases); original JSX replaced with `<Name …/>` + import.
- **Create variant**: duplicate with the style delta; if the project uses `class-variance-authority`, offer adding a variant to the existing `cva()` instead.

## 5. Modes, panels, windows

State machine in `core/engine`:

- **Test mode** — pointer events pass through to the app; overlay off; console/network panels live.
- **Design mode** — a transparent overlay above the `WebContentsView` captures pointer events. Click = select, double-click = text edit, ⌥ = measure distances, ⌘-click = deep select. Breakpoint toolbar (375/768/1280 defaults, plus the project's Tailwind screens) resizes the preview viewport with rulers.
- **Components tab** — isolated canvas: the bundler plugin serves a virtual harness route (`/__artic__/component/<id>`) mounting one component with prop controls generated from its types (react-docgen-typescript). No Storybook dependency. The project's `design.md` feeds token autocomplete and AI context.

UI stack: React renderer + **Dockview** (dockable/floating/serializable panel layouts, ADR-0005) + **Zustand**. Panels: Layers, Properties/Styles, Element Code (CodeMirror 6), Console, Git, AI Chat, Terminal (xterm.js + node-pty).

**Multi-window**: a detached panel is a new `BrowserWindow` loading the same renderer with `?panel=<id>`. Canonical state lives in the **main process**; renderers are synced views (zustand middleware over IPC broadcast). The preview `WebContentsView` belongs to main and can re-attach to any window (preview on a second monitor). Embedded DevTools: `webContents.setDevToolsWebContents(panelView.webContents)` + `inspectElement(x, y)` from the current selection; CDP (`webContents.debugger`) powers the console proxy and metrics.

## 6. AI layer

```ts
interface AiProvider {
  id: "claude-agent" | "openrouter" | "ollama" | "lmstudio";
  chat(req: ChatRequest): AsyncIterable<AgentEvent>; // streaming + tool calls
  capabilities: { tools: boolean; vision: boolean; maxContext: number };
}
```

- **Claude**: `@anthropic-ai/claude-agent-sdk` in the main process; account login or API key. Gets the full agent loop, permissions, subagents, native skills.
- **OpenRouter / Ollama / LM Studio**: OpenAI-compatible APIs via Vercel AI SDK (`@ai-sdk/openai-compatible`); Artic runs its own lightweight tool loop.
- **One tool set, two adapters** (ADR-0006): `read_file`, `search_project`, `get_selected_element` (includes an element screenshot via `capturePage` for vision models), `edit_element_style`, `create_component`, `run_dev_server_check`. Registered as an in-process MCP server for Claude (`createSdkMcpServer`) and as AI SDK tool definitions for the rest.
- **Skills** (ADR-0008): Claude Code skill format is Artic's native format. Project skills in `<project>/.artic/skills/`, global in `~/.artic/skills/`, installable from GitHub (e.g. ui-ux-pro-max-skill). Native loading with Claude; prompt injection with keyword selection for other providers. The project's `design.md` is an always-on implicit skill for design tasks.
- API keys stored with Electron `safeStorage`.

## 7. i18n-aware text editing

`packages/core/i18n`:

1. **Detect**: deps (`react-i18next`, `next-intl`, `react-intl`) + catalog locations (`public/locales/**`, `messages/*.json`). Config: `.artic/config.json` → `i18n: { library, catalogPath, defaultLocale, writeMode: "catalog" | "jsx" | "ask" }`.
2. **On text edit**: the AST tells whether the node is a literal or `t('key')` / `<Trans>` / `formatMessage({id})` / `useTranslations()('key')`. Keys resolve to the active locale's catalog entry, edited with jsonc-parser (format-preserving). ICU placeholders (`{name}`, plurals) are protected in the text editor UI.
3. **Hardcoded string in an i18n project**: offer "externalize" — generate a key following the catalog's conventions, add to the default catalog, replace with `t('key')`.
4. **Locale switcher** in the preview toolbar.

## 8. Security model

- Artic executes arbitrary project dev scripts and injects code into them; the bridge must contain **no eval, no network exfiltration** — it talks only to the editor via the typed channel.
- Preview `WebContentsView`: own session partition, `nodeIntegration: false`, `contextIsolation: true`, minimal preload.
- IPC surface: allowlisted, zod-validated at both ends.
- Secrets: `safeStorage`; never written to project files.
- The security-reviewer agent audits every change to `packages/bridge`, preload scripts, and the IPC surface.

## 9. Monorepo

pnpm workspaces + Turborepo, strict TypeScript. See [README](../README.md#repository-layout) for the package map and [ROADMAP.md](ROADMAP.md) for phasing. Fixture/demo projects live in their own repositories (starting with [vite-react-tailwind](https://github.com/JoelBerus/vite-react-tailwind), a landing page + dashboard) — Artic opens a project as a folder, VS Code-style, so fixtures are ordinary standalone user projects. Test setup clones them into the gitignored `fixtures/` directory to back the tester agent's e2e suites (Vitest for core, Playwright-Electron for the studio).
