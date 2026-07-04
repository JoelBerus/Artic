/**
 * Artic bridge client — injected into the user's app by the bundler plugin.
 * Runs in an untrusted host: no eval, no external network calls; it only
 * exchanges typed messages with the editor via window.postMessage.
 */

const PROTOCOL_VERSION = 0;
const ATTR = "data-artic-id";

type Mode = "test" | "design";

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

let mode: Mode = "test";
let selectedEl: Element | null = null;
let editorOrigin = "*"; // editor iframe parent; messages carry no secrets

function post(type: string, payload: unknown): void {
  const target = window.parent !== window ? window.parent : window;
  target.postMessage({ type, protocolVersion: PROTOCOL_VERSION, payload }, editorOrigin);
}

function rectOf(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
}

function styleSummary(el: Element) {
  const s = window.getComputedStyle(el);
  return {
    display: s.display,
    position: s.position,
    fontSize: s.fontSize,
    fontWeight: s.fontWeight,
    color: s.color,
    backgroundColor: s.backgroundColor,
    margin: s.margin,
    padding: s.padding,
    borderRadius: s.borderRadius,
  };
}

function directText(el: Element): string | null {
  const nodes = Array.from(el.childNodes);
  const textNodes = nodes.filter(
    (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim().length > 0
  );
  const elementChildren = nodes.filter((n) => n.nodeType === Node.ELEMENT_NODE);
  if (textNodes.length === 1 && elementChildren.length === 0) {
    return textNodes[0]!.textContent;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Console proxy — mirrors app console output to the editor. Patched methods
// still call through to the originals; failures here must never break the app.
// ---------------------------------------------------------------------------

function safeStringify(value: unknown, depth = 0): string {
  try {
    if (value === null || value === undefined) return String(value);
    const t = typeof value;
    if (t === "string") return value as string;
    if (t === "number" || t === "boolean" || t === "bigint") return String(value);
    if (t === "function") return `ƒ ${(value as { name?: string }).name || "anonymous"}()`;
    if (value instanceof Error) return `${value.name}: ${value.message}`;
    if (value instanceof Element) return `<${value.tagName.toLowerCase()}>`;
    if (depth >= 2) return Array.isArray(value) ? `Array(${value.length})` : "{…}";
    if (Array.isArray(value)) {
      return `[${value.slice(0, 10).map((v) => safeStringify(v, depth + 1)).join(", ")}${value.length > 10 ? ", …" : ""}]`;
    }
    const entries = Object.entries(value as Record<string, unknown>).slice(0, 12);
    return `{${entries.map(([k, v]) => `${k}: ${safeStringify(v, depth + 1)}`).join(", ")}}`;
  } catch {
    return "[unserializable]";
  }
}

const CONSOLE_LEVELS = ["log", "info", "warn", "error"] as const;
for (const level of CONSOLE_LEVELS) {
  const original = console[level].bind(console);
  console[level] = (...args: unknown[]) => {
    original(...args);
    try {
      post("bridge:console", {
        level,
        text: args.map((a) => safeStringify(a)).join(" "),
        ts: Date.now(),
      });
    } catch {
      /* never break the host app */
    }
  };
}
window.addEventListener("error", (e) => {
  post("bridge:console", {
    level: "error",
    text: `Uncaught ${e.message} (${e.filename?.split("/").pop() ?? "?"}:${e.lineno})`,
    ts: Date.now(),
  });
});
window.addEventListener("unhandledrejection", (e) => {
  post("bridge:console", {
    level: "error",
    text: `Unhandled rejection: ${safeStringify(e.reason)}`,
    ts: Date.now(),
  });
});

// ---------------------------------------------------------------------------
// Live props via React fiber — walk up from the host element's fiber to the
// nearest function/class component and serialize its memoizedProps.
// ---------------------------------------------------------------------------

function fiberOf(el: Element): { return?: unknown } | null {
  for (const key of Object.keys(el)) {
    if (key.startsWith("__reactFiber$")) {
      return (el as unknown as Record<string, { return?: unknown }>)[key] ?? null;
    }
  }
  return null;
}

interface FiberLike {
  type?: unknown;
  memoizedProps?: Record<string, unknown>;
  return?: FiberLike | null;
}

function ownerComponent(el: Element): { name: string; props: string } | null {
  try {
    let fiber = fiberOf(el) as FiberLike | null;
    let hops = 0;
    while (fiber && hops < 50) {
      const t = fiber.type;
      if (typeof t === "function") {
        const name = (t as { displayName?: string; name?: string }).displayName ?? (t as { name?: string }).name ?? "Anonymous";
        const props: Record<string, string> = {};
        for (const [k, v] of Object.entries(fiber.memoizedProps ?? {})) {
          if (k === "children") continue;
          props[k] = safeStringify(v, 1);
        }
        return { name, props: JSON.stringify(props) };
      }
      fiber = fiber.return ?? null;
      hops++;
    }
  } catch {
    /* fiber internals shift between React versions — degrade to null */
  }
  return null;
}

function componentNameFor(el: Element): string | undefined {
  const id = el.getAttribute(ATTR);
  if (!id) return undefined;
  // "src/components/Button.tsx:12:4" → "Button"
  const file = id.slice(0, id.lastIndexOf(":", id.lastIndexOf(":") - 1));
  const base = file.split("/").pop() ?? "";
  const name = base.replace(/\.[jt]sx$/, "");
  return name || undefined;
}

function elementRef(el: Element) {
  const id = el.getAttribute(ATTR);
  if (!id) return null;
  const owner = ownerComponent(el);
  return {
    articId: id,
    tag: el.tagName.toLowerCase(),
    componentName: componentNameFor(el),
    rect: rectOf(el),
    computed: styleSummary(el),
    className: typeof el.className === "string" ? el.className : "",
    text: directText(el),
    props: owner?.props ?? null,
    ownerName: owner?.name ?? null,
  };
}

function findTagged(x: number, y: number): Element | null {
  let el = document.elementFromPoint(x, y);
  while (el && el !== document.body) {
    if (el.hasAttribute(ATTR)) return el;
    el = el.parentElement;
  }
  return null;
}

function buildTree(rootEl: Element): unknown[] {
  const walk = (el: Element): unknown[] => {
    const out: unknown[] = [];
    for (const child of Array.from(el.children)) {
      if (child.hasAttribute(ATTR)) {
        out.push({
          articId: child.getAttribute(ATTR)!,
          tag: child.tagName.toLowerCase(),
          componentName: componentNameFor(child),
          children: walk(child),
        });
      } else {
        out.push(...walk(child));
      }
    }
    return out;
  };
  return walk(rootEl);
}

function select(el: Element | null): void {
  selectedEl = el;
  post("bridge:select", el ? elementRef(el) : null);
}

// Track the selected element across scroll/resize/HMR re-renders.
function trackSelected(): void {
  if (!selectedEl) return;
  if (!document.contains(selectedEl)) {
    // HMR replaced the node — try to re-find by id.
    const id = selectedEl.getAttribute?.(ATTR);
    const again = id ? document.querySelector(`[${ATTR}="${CSS.escape(id)}"]`) : null;
    if (again) {
      selectedEl = again;
      post("bridge:select", elementRef(again));
    }
    return;
  }
  post("bridge:selected-moved", {
    articId: selectedEl.getAttribute(ATTR),
    rect: rectOf(selectedEl),
  });
}

let raf = 0;
function scheduleTrack(): void {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(trackSelected);
}

window.addEventListener("scroll", scheduleTrack, { capture: true, passive: true });
window.addEventListener("resize", scheduleTrack, { passive: true });
new MutationObserver(() => {
  scheduleTrack();
  if (treeRequested) scheduleTree();
}).observe(document.documentElement, { childList: true, subtree: true, attributes: false });

let treeRequested = false;
let treeTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleTree(): void {
  clearTimeout(treeTimer);
  treeTimer = setTimeout(() => post("bridge:tree", buildTree(document.body)), 200);
}

// In design mode the editor overlay owns the pointer; it asks us to hit-test.
window.addEventListener("message", (event: MessageEvent) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object" || typeof msg.type !== "string") return;
  if (msg.protocolVersion !== PROTOCOL_VERSION) return;

  switch (msg.type) {
    case "editor:set-mode": {
      mode = msg.payload?.mode === "design" ? "design" : "test";
      if (mode === "test") select(null);
      break;
    }
    case "editor:hit-test": {
      const { x, y, intent } = msg.payload ?? {};
      const el = findTagged(Number(x), Number(y));
      if (intent === "select") {
        select(el);
      } else {
        post("bridge:hover", el ? elementRef(el) : null);
      }
      break;
    }
    case "editor:select-id": {
      const el = document.querySelector(`[${ATTR}="${CSS.escape(msg.payload?.articId ?? "")}"]`);
      select(el);
      if (el) el.scrollIntoView({ block: "nearest" });
      break;
    }
    case "editor:reselect-file-line": {
      const { file, line } = msg.payload ?? {};
      const all = Array.from(document.querySelectorAll(`[${ATTR}]`));
      let best: { el: Element; dist: number } | null = null;
      for (const el of all) {
        const id = el.getAttribute(ATTR)!;
        if (!id.startsWith(`${file}:`)) continue;
        const parts = id.split(":");
        const elLine = Number(parts[parts.length - 2]);
        const dist = Math.abs(elLine - Number(line));
        if (!best || dist < best.dist) best = { el, dist };
      }
      select(best ? best.el : null);
      break;
    }
    case "editor:request-tree": {
      treeRequested = true;
      post("bridge:tree", buildTree(document.body));
      break;
    }
  }
});

post("bridge:ready", { url: location.href, title: document.title });
