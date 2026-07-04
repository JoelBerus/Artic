# Roadmap

Each phase has explicit exit criteria. A phase is done when its criteria pass on the fixture projects (standalone demo repos, one per supported bundler, starting with [vite-react-tailwind](https://github.com/JoelBerus/vite-react-tailwind); cloned locally into the gitignored `fixtures/`) and docs are updated.

## Phase 0 — Architecture ✅ (this repo state)

Monorepo scaffolding, ARCHITECTURE.md, PRD, ADRs 0001–0008, bridge protocol spec, design.md, agent definitions.

**Exit criteria:** docs internally consistent; repo published to GitHub.

## Phase 1 — Vertical MVP (Vite + Tailwind + React 18 only) ✅

The narrowest slice that proves the whole loop:

- ✅ Open a project (dialog or `ARTIC_PROJECT` path); detect Vite; `artic setup` installs the `@artic/bridge` plugin via config codemod + local dependency link.
- ✅ DevServerManager launches the project's dev script, parses the port (ANSI-safe), embeds the app in the preview.
- ✅ **Test mode**: interactive preview (overlay releases the pointer).
- ✅ **Design mode**: hover/select overlay with component label and size measurement; layers panel (component tree from the bridge); properties panel (text, raw Tailwind classes, quick controls for size/weight/padding/radius/colors, element source code).
- ✅ Edit Tailwind `className` and literal text → write-back via recast/offset-splice → HMR reload → re-selection by file+line survives.
- ✅ Undo/redo command stack (⌘Z/⇧⌘Z); computed `className`/mixed children degrade to explicit errors, never wrong writes.

**Exit criteria — verified by `apps/studio/e2e/phase1.mjs` (Playwright-Electron):** visually edited the [vite-react-tailwind](https://github.com/JoelBerus/vite-react-tailwind) demo; diff contained only the intended lines in `Hero.tsx`; undo restored a clean tree.

*Deferred to Phase 2:* live CSS override pre-write-back (HMR latency proved acceptable), ⌥ distance measurements, double-click text editing in the canvas, preview in `WebContentsView` (Phase 1 uses an iframe inside the renderer — revisit ADR-0004 when embedded DevTools lands).

## Phase 2 — Any bundler + code & debug panels 🔨 (slice 1 done)

Done (verified by `apps/studio/e2e/phase2.mjs`):
- ✅ **Integrated git** (simple-git in main): branch list/switch/create, status with per-file state, inline colored diff, discard file, commit-all, recent commits.
- ✅ **Element code panel** (CodeMirror 6): opens the selected element's file scrolled to the element, syntax highlighting, editable, ⌘S saves through the undo history → HMR.
- ✅ **Console proxy**: app console (log/info/warn/error, objects safe-serialized) + uncaught errors/rejections mirrored into a filterable Console dock.
- ✅ **Live props via fiber**: owning function component's props shown live in the properties panel.
- ✅ Double-click on canvas jumps to text editing.

Remaining for Phase 2:
- Next.js (App Router; SWC plugin or Babel fallback per ADR-0002) and CRA/webpack adapters, with fixtures.
- Embedded Chromium DevTools (`setDevToolsWebContents`) — requires migrating the preview to `WebContentsView` (ADR-0004).
- IDE settings: themes, fonts, persisted layouts (Dockview).

**Exit criteria:** the Phase 1 loop passes on Next.js and CRA fixtures; DevTools inspects the selected element.

## Phase 3 — AI

- `AiProvider` interface; Claude via Agent SDK (account login or API key); Ollama/LM Studio and OpenRouter via Vercel AI SDK with a built-in tool loop.
- Shared agent tools: read/search project, edit selected element, create component, element screenshot for vision models.
- Skills system (Claude Code skill format) with GitHub installer; project `design.md` auto-loaded as design context.

**Exit criteria:** "make this button larger and match the brand color" on a selected element produces a correct code edit from all three provider types.

## Phase 4 — Components & i18n

- Components tab: isolated canvas per component (virtual harness route), prop controls generated from types (react-docgen-typescript).
- "Create component" (extract-to-`/components` codemod) and "create variant" (cva-aware).
- i18n write-back (react-i18next, next-intl, FormatJS) + "externalize string" codemod; locale switcher in preview toolbar.
- Detachable panels into separate windows; advanced responsive tools.

**Exit criteria:** text edit on an i18n fixture edits the catalog JSON only; extracted component compiles and renders.

## Phase 5 — Polish & launch

- CSS / CSS Modules / styled-components write-back; React 19 support hardening.
- Marketing site (`apps/web`); auto-update (electron-updater); code signing & notarization.
- Public GitHub launch: README polish, demo GIFs, contribution guide.

**Exit criteria:** signed installers for macOS/Windows/Linux; site live; onboarding a fresh user takes < 5 minutes.

## Known schedule risks

1. **Next.js + SWC instrumentation** (Rust plugin) — largest unknown; isolated in Phase 2 with a documented Babel fallback.
2. **Dynamic code write-back** (computed `className`, UI-library components) — degrade to explicit read-only, never guess.
3. **Tailwind fidelity** (arbitrary values, plugins) — inline-style escape hatch.
