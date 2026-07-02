# Roadmap

Each phase has explicit exit criteria. A phase is done when its criteria pass on the fixture projects (standalone demo repos, one per supported bundler, starting with [vite-react-tailwind](https://github.com/JoelBerus/vite-react-tailwind); cloned locally into the gitignored `fixtures/`) and docs are updated.

## Phase 0 — Architecture ✅ (this repo state)

Monorepo scaffolding, ARCHITECTURE.md, PRD, ADRs 0001–0008, bridge protocol spec, design.md, agent definitions.

**Exit criteria:** docs internally consistent; repo published to GitHub.

## Phase 1 — Vertical MVP (Vite + Tailwind + React 18 only)

The narrowest slice that proves the whole loop:

- Open a project; detect Vite; `artic setup` installs `@artic/bridge` plugin via config codemod.
- DevServerManager launches the project's dev script (node-pty), detects the port, embeds it in a `WebContentsView`.
- **Test mode**: interactive preview.
- **Design mode**: hover/select overlay with measurements; layers panel (component tree); properties panel.
- Edit Tailwind `className` (spacing, color, typography, layout) and literal text → write-back via recast → HMR reload → re-selection survives.
- Live CSS override for instant feedback; debounced write-back; undo/redo command stack.

**Exit criteria:** visually edit a real Vite+Tailwind project and get a clean, minimal `git diff` containing only intended changes.

## Phase 2 — Any bundler + code & debug panels

- Next.js (App Router; SWC plugin or Babel fallback per ADR-0002) and CRA/webpack adapters.
- Element code panel (CodeMirror 6), live props via fiber (bippy), console proxy, embedded Chromium DevTools (`setDevToolsWebContents`).
- Integrated git: branches, status, commit, diff view (simple-git in main process).
- IDE settings: themes, fonts, persisted Dockview layouts.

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
