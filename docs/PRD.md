# Artic — Product Requirements Document

## Vision

A designer opens their team's real React repo, flips to Design mode, and adjusts spacing, colors, and copy on the live app the way they would in Figma. A developer reviews the resulting PR and sees a minimal, idiomatic diff. AI is available at every step, grounded in the selected element. No new file format, no export step, no drift between design and code.

## Personas

- **Frontend developer ("Dev Dana")** — lives in the code, wants a faster visual loop for styling and a first-class debug view (props, console, DevTools) next to the live app.
- **Technical designer ("Design Diego")** — comfortable with Figma and basic HTML/CSS, not with ASTs. Wants to restyle and re-copy the real product safely, on a branch, without breaking anything.
- **AI-assisted builder ("Builder Bri")** — prompts more than types. Wants "select element → describe change → review diff".

## Non-goals

- Not a website builder or scaffolder — Artic opens existing projects.
- No proprietary design format — the source of truth is always the user's code.
- No design-only artboards disconnected from running code.
- Not a general-purpose IDE replacement — code editing is scoped to what the visual workflow needs.

## User stories & acceptance criteria

### 1. Open & run any React project (Test mode)
As a user, I open a local React project and see it running inside Artic.
- ✅ Bundler auto-detected (Vite, Next.js, CRA, webpack) with manual override.
- ✅ `artic setup` instruments the project (config codemod + devDependency) with a shown, reversible diff.
- ✅ Dev server starts/stops/restarts from Artic; port auto-detected; errors surfaced in a terminal panel.
- ✅ Test mode is fully interactive with working HMR.

### 2. Select elements (Design mode)
As a designer, I hover and click elements and see Figma-style selection.
- ✅ Hover highlight with component name + dimensions; click selects; ⌘-click deep-selects; ⌥ shows distance measurements.
- ✅ Selection maps to exact source location (file:line) even after HMR reloads.
- ✅ Layers panel shows the component tree; selection syncs both ways.

### 3. Edit styles
As a designer, I change layout, spacing, typography, and color from a properties panel.
- ✅ Changes render instantly (<16 ms perceived) and persist to source within ~1 s.
- ✅ Tailwind projects get class edits honoring the project's config tokens; non-Tailwind falls back to inline style.
- ✅ Undo/redo works across visual and code effects.
- ✅ Ambiguous/dynamic cases degrade to read-only with "open code" — never a wrong write.

### 4. Edit text (i18n-aware)
As a designer, I double-click text and retype it.
- ✅ Literal JSX text edits the JSX; translated text edits the active locale's catalog file.
- ✅ ICU placeholders are protected; "externalize string" offered in i18n projects.
- ✅ Behavior configurable (`catalog` / `jsx` / `ask`).

### 5. Element code & debug panel
As a developer, I inspect the selected element's source, live props, and console.
- ✅ Code panel shows the defining JSX with syntax highlighting, editable, synced to selection.
- ✅ Live props via React fiber; console proxy; one-click "inspect in DevTools" opens embedded Chromium DevTools at that element.

### 6. Create component / create variant
As a user, I extract a selection into `/components` or duplicate it with changes.
- ✅ Extract generates a typed component with props inferred from free identifiers, using the project's folder and import conventions.
- ✅ Variant uses `cva` when present; otherwise duplicates with the style delta.

### 7. Components tab
As a user, I design components in isolation.
- ✅ Component library scanned from the project's components directory.
- ✅ Isolated canvas with auto-generated prop controls; project `design.md` drives token autocomplete and AI context.

### 8. Responsive tools
- ✅ Breakpoint toolbar with sensible defaults (375/768/1280) plus the project's Tailwind screens; rulers and viewport resize; visual layout-debug overlay (flex/grid outlines).

### 9. Git
- ✅ Branch list/switch/create, status, staged diff view, commit — without leaving Artic.
- ✅ Visual edits produce minimal diffs (formatting of untouched code preserved).

### 10. AI assistant
- ✅ Providers: Claude (Agent SDK; account login or API key), Ollama/LM Studio, OpenRouter — selectable in settings.
- ✅ Chat is grounded in the current selection (source, live props, screenshot for vision models) and can apply edits through the same write-back pipeline (reviewable).
- ✅ Skills installable from GitHub (Claude Code skill format).

### 11. Workspace
- ✅ Dockable/floating panels with persisted layouts; panels detachable into separate OS windows; theme + font settings; quick-access mode switcher (Test / Design / Components).

## Success metrics

- Time from "open project" to "first persisted visual edit" < 5 minutes on a stock Vite+Tailwind repo.
- ≥ 95 % of style edits on fixture projects produce diffs touching only the intended attribute.
- Zero incorrect writes: ambiguous cases must degrade to read-only (tracked as a hard bug class).

## Competitive references

- **Tempo** — Electron design+dev IDE; validates modes, git UI, agent chat.
- **Onlook** — open source; validates build-time instrumentation (`data-oid`) + AST write-back on Next+Tailwind. Artic differentiates on any-bundler support, embedded real DevTools, i18n-aware text, and provider-agnostic AI.
