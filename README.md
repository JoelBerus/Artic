# Artic

**Design on your real app. Ship real code.**

Artic is a desktop visual editor + AI-first IDE for React. It runs your actual React app live — dev server, HMR and all — and lets you select and edit elements Figma-style (styles, layout, text, variants). Every change is written back to your source code as a clean, reviewable diff. No proprietary format, no lock-in: Artic edits the project you already have.

> **Status: demo (Phase 1 — vertical MVP working).** Artic opens a real Vite + React + Tailwind project, runs its dev server embedded, and lets you select elements Figma-style and edit text/Tailwind classes with clean, undoable diffs written back to source. See the [roadmap](docs/ROADMAP.md). The reference project lives at [vite-react-tailwind](https://github.com/JoelBerus/vite-react-tailwind).

![Artic Phase 1 editor](docs/assets/phase1-editor.png)

```bash
pnpm install && pnpm build
ARTIC_PROJECT=../vite-react-tailwind pnpm --filter @artic/studio exec electron .   # or open a folder from the UI
node apps/studio/e2e/phase1.mjs   # Playwright-Electron exit-criteria test
```

## Why Artic

Tools like [Tempo](https://tempo-electron.vercel.app/) and [Onlook](https://onlook.com) proved that "the Cursor for designers" is the right idea: a WYSIWYG layer on top of a running React codebase. Artic pushes on three fronts:

- **Any React project.** Automatic bundler detection (Vite, Next.js, CRA, custom webpack) — `artic setup` instruments your existing project, it never scaffolds a new one.
- **Two honest modes.** **Test mode** runs your app fully interactive with an embedded Chromium DevTools. **Design mode** overlays Figma-style selection, measurements, and property editing on the same live view.
- **AI where you point.** Chat with Claude (Agent SDK), local models (Ollama / LM Studio), or anything on OpenRouter — with the selected element, its live props, and its source as context. Skills-compatible (Claude Code skill format, e.g. [ui-ux-pro-max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)).

## How it works

```
click element ──► data-artic-id ──► sidecar map {file, line, col}
      ▲                                     │
      │                                     ▼
  live preview ◄── HMR ◄── write-back (recast AST edit, format-preserving)
```

1. A build-time plugin (Babel/Vite/Next/webpack adapters) tags each JSX element with a stable `data-artic-id`, mapped to its source location in a sidecar file.
2. A bridge script inside your app reports geometry, live props (React fiber), and the component tree to the editor over a typed RPC protocol.
3. Edits apply instantly as live CSS overrides, then land in your source via format-preserving AST codemods (Tailwind-first `className` editing, inline-style fallback). HMR reconciles.
4. Text edits are i18n-aware: if the string comes from react-i18next / next-intl / FormatJS, Artic edits the translation catalog, not the JSX.

Full design: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · decisions: [docs/adr/](docs/adr/)

## Feature overview

| | |
|---|---|
| 🖥️ Live preview | Your real dev server in an embedded `WebContentsView`, with HMR |
| 🎯 Element inspection | DOM → source mapping via build-time instrumentation (React 19-safe) |
| 🎨 Design mode | Figma-style selection, handles, measurements, property panels |
| 🧪 Test mode | Fully interactive app + embedded Chromium DevTools, console, live props |
| 📱 Responsive | Breakpoint toolbar (reads your Tailwind config), visual debug |
| 🌍 i18n-aware text editing | Edits translation catalogs when your project uses one |
| 🧩 Components tab | Isolated component canvas, "create component" / "create variant" codemods, guided by your project's `design.md` |
| 🌿 Git built in | Branch switching, status, commits, clean diffs |
| 🤖 Multi-provider AI | Claude Agent SDK, Ollama/LM Studio, OpenRouter — one tool interface |
| 🪟 Flexible workspace | Dockable panels, detachable windows, themes & fonts |

## Repository layout

```
apps/studio      Electron app (main / preload / renderer)
apps/web         Marketing site (Next.js)
packages/core    Editor engine — decoupled from Electron (portable to web)
packages/bridge  Runs inside the user's app: client + per-bundler plugins
packages/ai      Multi-provider AI layer + skills
packages/protocol Typed contracts (zod) for editor↔bridge and IPC
packages/ui      Internal design system
packages/cli     `artic setup` / `artic doctor`
docs/            Architecture, PRD, ADRs, roadmap, bridge protocol
```

## Documentation

- [Product requirements (PRD)](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Bridge protocol](docs/BRIDGE_PROTOCOL.md)
- [Design system](docs/design.md)
- [Architecture decision records](docs/adr/)

## Contributing

Artic is built in layers by specialized agents (see [.claude/agents/](.claude/agents/)) coordinated through Claude Code, with human review on every phase. Issues and PRs are welcome once Phase 1 lands.

## License

[Apache-2.0](LICENSE)
