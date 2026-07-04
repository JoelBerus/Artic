import { z } from "zod";

export const PROTOCOL_VERSION = 0 as const;

/** Source location encoded in data-artic-id: "<relativeFile>:<line>:<col>" */
export const ArticId = z.string().regex(/^.+:\d+:\d+$/);
export type ArticId = z.infer<typeof ArticId>;

export function parseArticId(id: ArticId): { file: string; line: number; col: number } {
  const lastColon = id.lastIndexOf(":");
  const midColon = id.lastIndexOf(":", lastColon - 1);
  return {
    file: id.slice(0, midColon),
    line: Number(id.slice(midColon + 1, lastColon)),
    col: Number(id.slice(lastColon + 1)),
  };
}

export const RectSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
});
export type Rect = z.infer<typeof RectSchema>;

/** Curated computed-style subset shown in the properties panel. */
export const StyleSummarySchema = z.object({
  display: z.string(),
  position: z.string(),
  fontSize: z.string(),
  fontWeight: z.string(),
  color: z.string(),
  backgroundColor: z.string(),
  margin: z.string(),
  padding: z.string(),
  borderRadius: z.string(),
});
export type StyleSummary = z.infer<typeof StyleSummarySchema>;

export const ElementRefSchema = z.object({
  articId: ArticId,
  tag: z.string(),
  componentName: z.string().optional(),
  rect: RectSchema,
  computed: StyleSummarySchema,
  className: z.string(),
  /** Direct text content if the element has a single text child (else null). */
  text: z.string().nullable(),
  /** Live props of the owning function component (safe-serialized JSON), if resolvable. */
  props: z.string().nullable().optional(),
  /** Name of the owning function component from the fiber tree, if resolvable. */
  ownerName: z.string().nullable().optional(),
});
export type ElementRef = z.infer<typeof ElementRefSchema>;

export interface TreeNode {
  articId: string;
  tag: string;
  componentName?: string;
  children: TreeNode[];
}
export const TreeNodeSchema: z.ZodType<TreeNode> = z.lazy(() =>
  z.object({
    articId: z.string(),
    tag: z.string(),
    componentName: z.string().optional(),
    children: z.array(TreeNodeSchema),
  })
);

// ---------------------------------------------------------------------------
// Bridge → Editor
// ---------------------------------------------------------------------------

export const BridgeEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("bridge:ready"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: z.object({ url: z.string(), title: z.string() }),
  }),
  z.object({
    type: z.literal("bridge:hover"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: ElementRefSchema.nullable(),
  }),
  z.object({
    type: z.literal("bridge:select"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: ElementRefSchema.nullable(),
  }),
  z.object({
    type: z.literal("bridge:selected-moved"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: z.object({ articId: ArticId, rect: RectSchema }),
  }),
  z.object({
    type: z.literal("bridge:tree"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: z.array(TreeNodeSchema),
  }),
  z.object({
    type: z.literal("bridge:console"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: z.object({
      level: z.enum(["log", "info", "warn", "error"]),
      text: z.string(),
      ts: z.number(),
    }),
  }),
]);
export type BridgeEvent = z.infer<typeof BridgeEventSchema>;

// ---------------------------------------------------------------------------
// Editor → Bridge
// ---------------------------------------------------------------------------

export const EditorCommandSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("editor:set-mode"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: z.object({ mode: z.enum(["test", "design"]) }),
  }),
  z.object({
    type: z.literal("editor:hit-test"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: z.object({ x: z.number(), y: z.number(), intent: z.enum(["hover", "select"]) }),
  }),
  z.object({
    type: z.literal("editor:select-id"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: z.object({ articId: ArticId }),
  }),
  z.object({
    type: z.literal("editor:reselect-file-line"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: z.object({ file: z.string(), line: z.number() }),
  }),
  z.object({
    type: z.literal("editor:request-tree"),
    protocolVersion: z.literal(PROTOCOL_VERSION),
    payload: z.object({}),
  }),
]);
export type EditorCommand = z.infer<typeof EditorCommandSchema>;

export function makeEvent<T extends BridgeEvent["type"]>(
  type: T,
  payload: Extract<BridgeEvent, { type: T }>["payload"]
): BridgeEvent {
  return { type, protocolVersion: PROTOCOL_VERSION, payload } as BridgeEvent;
}

export function makeCommand<T extends EditorCommand["type"]>(
  type: T,
  payload: Extract<EditorCommand, { type: T }>["payload"]
): EditorCommand {
  return { type, protocolVersion: PROTOCOL_VERSION, payload } as EditorCommand;
}
