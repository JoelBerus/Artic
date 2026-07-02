# @artic/bridge

Code that runs **inside the user's app**: the injected client (`client/` — fiber walker, geometry reporting, RPC) and per-bundler instrumentation plugins (`plugins/babel`, `plugins/vite`, `plugins/next`, `plugins/webpack`) that inject `data-artic-id` and serve the sidecar source map. Spec: [docs/BRIDGE_PROTOCOL.md](../../docs/BRIDGE_PROTOCOL.md), decision: ADR-0002.

**Security rule:** no eval, no external network calls, fail soft — this code executes in untrusted host apps.
