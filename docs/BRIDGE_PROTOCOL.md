# Bridge Protocol (v0 draft)

Typed message contract between the **editor** (Electron renderer/main) and the **bridge client** running inside the user's app. Canonical schemas live in `packages/protocol` (zod); this document is the human-readable spec. Every message carries `protocolVersion`.

## Transport

- **Primary**: `postMessage` through the preview webview's preload → Electron IPC.
- **Secondary**: WebSocket exposed by the bundler plugin (HMR coordination; future web target).

Envelope:

```ts
interface BridgeMessage<T extends string, P> {
  protocolVersion: 0;
  type: T;        // e.g. "bridge:selection-candidate"
  id?: string;    // present on request/response pairs
  payload: P;
}
```

## Bridge → Editor events

| type | payload | notes |
|---|---|---|
| `bridge:ready` | `{ reactVersion, instrumented: boolean, mapVersion? }` | sent on load; `instrumented=false` means fallback fiber-only mode |
| `bridge:hover` | `ElementRef` | throttled (~30 Hz) |
| `bridge:select` | `ElementRef` | on click in design mode |
| `bridge:tree` | `ComponentTreeNode` | fiber-derived tree for the layers panel |
| `bridge:layout-changed` | `{ ids: string[] }` | ResizeObserver/MutationObserver, throttled |
| `bridge:console` | `{ level, args, stack? }` | optional console proxy |

```ts
interface ElementRef {
  articId?: string;           // from data-artic-id (absent in fallback mode)
  rect: DOMRectLike;
  tag: string;
  componentName?: string;     // from fiber
  computed: StyleSummary;     // curated subset: box model, display, font, colors
  debugSource?: SourceLoc;    // React ≤18 fallback only
}
```

## Editor → Bridge requests

| type | payload → response | notes |
|---|---|---|
| `editor:set-mode` | `{ mode: "test" \| "design" }` | design mode enables hit-testing |
| `editor:get-element` | `{ articId } → ElementRef` | on-demand geometry refresh |
| `editor:get-props` | `{ articId } → { props: SerializedProps }` | fiber walk; functions/circulars summarized |
| `editor:apply-override` | `{ articId, css: Record<string,string> }` | instant live CSS override (pre-write-back) |
| `editor:clear-overrides` | `{ articIds?: string[] }` | after HMR reconciles |
| `editor:scroll-into-view` | `{ articId }` | from layers panel |
| `editor:set-viewport-meta` | `{ breakpoint }` | responsive tooling hooks |

## Source map sidecar

The bundler plugin serves `GET /__artic__/map` → `{ version, entries: Record<articId, { file, line, col, componentName }> }`. File paths are project-relative. The editor re-fetches on HMR events (`vite:afterUpdate` etc. relayed as `bridge:map-updated`).

## Versioning rules

- Additive fields: same version. Breaking changes: bump `protocolVersion`; editor supports N and N-1.
- Unknown message types are ignored and logged, never fatal — the bridge runs inside arbitrary user apps and must fail soft.

## Security constraints

- The bridge sends data only over the established channel to the editor; it never makes external network calls, never uses `eval`, and never reads storage/cookies of the user app beyond what's needed for the messages above.
- The editor validates every inbound message with zod before acting.
