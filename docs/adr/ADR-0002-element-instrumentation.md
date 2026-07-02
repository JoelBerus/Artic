# ADR-0002: Element identification via build-time `data-artic-id` + sidecar map

**Status:** Accepted · **Date:** 2026-07-02

## Context

Design mode needs DOM element → source location (file:line:col). Options:

1. **`fiber._debugSource`** (populated by `@babel/plugin-transform-react-jsx-development`) — zero setup, used by react-dev-inspector; **removed in React 19**.
2. **Inject source info into DOM attributes** (react-dev-inspector babel plugin: `data-inspector-line`/`-relative-path`) — verbose DOM, leaks paths into markup.
3. **Stable ID + sidecar map** (Onlook's `data-oid` approach) — one small attribute; `{file,line,col,componentName}` lives in a build-generated map served by the bundler plugin.

## Decision

Option 3: our own Babel plugin injects `data-artic-id` per JSXOpeningElement; the bundler plugin serves the sidecar map (`/__artic__/map`). React fiber (via bippy) is used **only** for live props and the component tree; `_debugSource` remains a location fallback for uninstrumented React ≤ 18 projects.

Per-bundler delivery: Vite via `@vitejs/plugin-react` babel option; Next.js via `withArtic()` wrapper (Babel fallback first, SWC wasm plugin later); CRA/webpack via babel config append. Projects we cannot instrument fall back to fiber-only inspect mode (read-only location where unavailable).

## Consequences

- React 19-proof; clean DOM; IDs stable across trivial re-renders → overlay survives HMR.
- We own a Babel plugin and per-bundler adapters (maintenance cost).
- **Biggest schedule risk**: Next.js defaults to SWC; forcing Babel disables SWC speedups and some Next features. A Rust/wasm SWC plugin is the durable fix — isolated in Phase 2.
