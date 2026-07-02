# ADR-0004: WebContentsView for the embedded preview

**Status:** Accepted · **Date:** 2026-07-02

## Context

The preview must embed the user's dev server page with strong isolation, DevTools access, and re-attachability across windows. Options: `<webview>` tag (Electron docs: architecturally unstable, discouraged), `<iframe>` (same-renderer, weak isolation, no DevTools control), `BrowserView` (deprecated), `WebContentsView` (current API).

## Decision

**`WebContentsView`** owned by the main process, positioned under the editor window's overlay layer. Isolation: dedicated session partition, `nodeIntegration: false`, `contextIsolation: true`, minimal preload that only relays the typed bridge channel.

## Consequences

- Full `webContents` API: `setDevToolsWebContents` (embedded Chromium DevTools panel), `inspectElement(x,y)`, `debugger` (CDP console/metrics), `capturePage` (AI screenshots), viewport resize for breakpoints.
- Re-attachable to any `BrowserWindow` → preview on a second monitor.
- Overlay hit-testing must be coordinated between renderer overlay and main-process view bounds (design-mode pointer routing) — a known implementation hotspot.
