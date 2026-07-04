import type { PluginObj, PluginPass } from "@babel/core";
import type * as BabelTypes from "@babel/types";

export interface ArticBabelOptions {
  /** Project root; file paths in ids are stored relative to it. */
  root?: string;
}

const ATTR_NAME = "data-artic-id";

function toRelative(root: string, filename: string): string {
  if (!root || !filename.startsWith(root)) return filename;
  let rel = filename.slice(root.length);
  if (rel.startsWith("/") || rel.startsWith("\\")) rel = rel.slice(1);
  return rel;
}

/**
 * Injects data-artic-id="<relativeFile>:<line>:<col>" on every JSX opening
 * element. line/col point at the JSXOpeningElement start (1-based line,
 * 0-based col), matching what @babel/parser reports so the editor can
 * relocate the exact node for write-back.
 */
export default function articBabelPlugin(
  { types: t }: { types: typeof BabelTypes },
  options: ArticBabelOptions = {}
): PluginObj<PluginPass> {
  return {
    name: "artic-inject-id",
    visitor: {
      JSXOpeningElement(path, state) {
        const loc = path.node.loc;
        if (!loc) return;

        // Skip fragments and elements that already carry an id (HMR re-runs).
        if (
          path.node.attributes.some(
            (a) =>
              a.type === "JSXAttribute" &&
              a.name.type === "JSXIdentifier" &&
              a.name.name === ATTR_NAME
          )
        ) {
          return;
        }

        // Only tag lowercase host elements — component JSX (<Button/>) forwards
        // props unpredictably; its rendered host elements get tagged at their
        // own definition site, which is where edits must land anyway.
        const nameNode = path.node.name;
        if (nameNode.type !== "JSXIdentifier") return;
        const isHostElement = /^[a-z]/.test(nameNode.name);
        if (!isHostElement) return;

        const filename = state.filename ?? state.file.opts.filename ?? "unknown";
        const rel = toRelative(options.root ?? state.cwd ?? "", filename);
        const id = `${rel}:${loc.start.line}:${loc.start.column}`;

        path.node.attributes.push(
          t.jsxAttribute(t.jsxIdentifier(ATTR_NAME), t.stringLiteral(id))
        );
      },
    },
  };
}
