# ADR-0005: Dockview for the panel/workspace system

**Status:** Accepted · **Date:** 2026-07-02

## Context

The IDE needs dockable, tabbed, floatable, resizable panels with serializable layouts (persisted per user) and support for detaching panels into separate OS windows. Candidates: Dockview, FlexLayout, Golden Layout (aging), rc-dock, hand-rolled.

## Decision

**Dockview** (dockview.dev): actively maintained, React-first, floating groups, full layout (de)serialization, themable — the closest fit to VS Code-grade docking on the web.

Detached OS windows are **not** Dockview popouts: a detached panel is a new `BrowserWindow` loading the renderer with `?panel=<id>`, reading the same main-process-canonical state over IPC (ADR-0001 state model).

## Consequences

- Layout persistence and quick mode presets (Test / Design / Components arrangements) come nearly free via `toJSON`/`fromJSON`.
- Dockview theming must be mapped to design.md tokens once, in `packages/ui`.
