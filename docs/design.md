# Artic Design System

Design language for the Artic editor UI and marketing site. This file doubles as the reference example of the `design.md` format Artic consumes from user projects (token autocomplete + AI design context).

## Principles

1. **The user's app is the hero.** The editor chrome recedes: dark, low-contrast surfaces; the preview gets the brightest, largest region.
2. **Figma-familiar, code-honest.** Selection, handles, and measurement idioms follow Figma muscle memory; panels always reveal the underlying code truthfully.
3. **Density with calm.** IDE-grade information density, but one accent color and generous 4px-grid spacing keep it quiet.

## Tokens

### Colors (dark theme — default)

| Token | Value | Use |
|---|---|---|
| `bg-base` | `#0E1116` | app background |
| `bg-surface` | `#161B22` | panels |
| `bg-raised` | `#1E242C` | popovers, inputs |
| `border-subtle` | `#2A313A` | panel dividers |
| `text-primary` | `#E6EDF3` | primary text |
| `text-muted` | `#8B949E` | labels, secondary |
| `accent` | `#4CC2FF` | selection, focus, primary actions (arctic blue) |
| `accent-dim` | `#1B4A63` | selected-row background |
| `success` | `#3FB950` | git added, pass |
| `warning` | `#D29922` | dirty state, degraded write-back |
| `danger` | `#F85149` | errors, git conflicts |

Overlay (design mode): selection stroke `accent` 1.5px; hover stroke `accent` at 60%; measurement lines `#FF7B72`; component badge `accent-dim` bg + `accent` text.

A light theme derives from the same scale (Phase 2, IDE settings).

### Typography

- **UI**: Inter — 13px base, 11px labels, 15px section titles; weights 400/500/600.
- **Code**: JetBrains Mono — 12.5px, ligatures on.
- Line height 1.45 UI / 1.6 code.

### Spacing & layout

- 4px base grid; panel padding 12px; control height 28px; border radius 6px (2px inside code panels).
- Panel chrome: 32px tab bars, Dockview theme mapped to the tokens above.
- Icons: Lucide, 16px, 1.5px stroke.

### Motion

- 120 ms ease-out for hover/selection; 200 ms for panel dock/undock. No motion on preview overlay geometry (must track the DOM 1:1, zero lag).

## Component conventions (editor UI)

- Internal components live in `packages/ui`, one folder per component (`Button/Button.tsx`, `Button/index.ts`).
- Variants via `class-variance-authority`; classes merged with `tailwind-merge`.
- Every interactive control: visible focus ring (`accent`, 2px offset), ARIA labels, full keyboard path.

## Voice

Short, imperative, no exclamation marks. Errors say what happened + one action ("Dev server exited (code 1). Open terminal"). English UI at launch; strings externalized from day one (we eat our own i18n dogfood).
