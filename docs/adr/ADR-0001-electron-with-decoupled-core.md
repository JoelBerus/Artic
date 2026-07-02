# ADR-0001: Electron shell with a platform-decoupled core

**Status:** Accepted · **Date:** 2026-07-02

## Context

Artic must run local dev servers, read/write project files, use git, and embed Chromium DevTools. Tempo ships as Electron; Onlook started on Electron and migrated to web (CodeSandbox SDK containers), which cost them significant re-architecture.

## Decision

Ship as an **Electron desktop app**, but keep all editor logic in `packages/core`, which never imports Electron or Node APIs. Core depends on injected interfaces (`FileSystem`, `ProcessRunner`, `Terminal`, `GitBackend`) implemented by the Electron main process. Canonical state lives in the main process; renderers are synced views.

## Consequences

- Local-first MVP with zero container infrastructure; native FS/git/process access; embedded DevTools via `webContents`.
- A future web target reimplements the interface layer (WebContainers or remote backend) without touching core — the Onlook migration pain is priced in from day one.
- Cost: interface indirection discipline must be enforced in review (core-dev + security agents check imports).
