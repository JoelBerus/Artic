import { parse as babelParse } from "@babel/parser";
import * as recast from "recast";
import type { FileSystem } from "./fs";

const b = recast.types.builders;
const n = recast.types.namedTypes;

function parseSource(source: string) {
  return recast.parse(source, {
    parser: {
      parse(src: string) {
        return babelParse(src, {
          sourceType: "module",
          plugins: ["jsx", "typescript"],
          tokens: true,
        });
      },
    },
  });
}

interface JsxAttributeNode {
  type: string;
  name?: { type: string; name?: string };
  value?: unknown;
}

interface JsxOpeningElementNode {
  type: "JSXOpeningElement";
  attributes: JsxAttributeNode[];
  loc?: { start: { line: number; column: number } } | null;
}

/** Find the JSXOpeningElement whose loc matches line:col (from data-artic-id). */
function findOpeningElement(ast: unknown, line: number, col: number) {
  let found: unknown = null;
  let foundElement: unknown = null;
  recast.types.visit(ast as recast.types.ASTNode, {
    visitJSXElement(path) {
      const opening = path.node.openingElement as unknown as JsxOpeningElementNode;
      const loc = opening.loc;
      if (loc && loc.start.line === line && loc.start.column === col) {
        found = opening;
        foundElement = path.node;
        return false;
      }
      this.traverse(path);
      return undefined;
    },
  });
  return { opening: found as JsxOpeningElementNode | null, element: foundElement };
}

export class ElementNotFoundError extends Error {
  constructor(file: string, line: number, col: number) {
    super(
      `No JSX element at ${file}:${line}:${col} — the file changed since the app was instrumented. Reload the preview and try again.`
    );
    this.name = "ElementNotFoundError";
  }
}

export class UnsupportedEditError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedEditError";
  }
}

export interface EditResult {
  file: string;
  before: string;
  after: string;
}

async function editFile(
  fs: FileSystem,
  file: string,
  mutate: (ast: unknown) => void
): Promise<EditResult> {
  const before = await fs.readFile(file);
  const ast = parseSource(before);
  mutate(ast);
  const after = recast.print(ast).code;
  await fs.writeFile(file, after);
  return { file, before, after };
}

/**
 * Replace the className string of the element at line:col.
 * Only touches string-literal classNames; computed expressions are rejected
 * (never guess — ADR-0007).
 */
export async function updateClassName(
  fs: FileSystem,
  file: string,
  line: number,
  col: number,
  newClassName: string
): Promise<EditResult> {
  return editFile(fs, file, (ast) => {
    const { opening } = findOpeningElement(ast, line, col);
    if (!opening) throw new ElementNotFoundError(file, line, col);

    const attr = opening.attributes.find(
      (a) => a.type === "JSXAttribute" && a.name?.name === "className"
    );

    if (!attr) {
      // No className yet — add one (before data-artic-id which babel appended last).
      const newAttr = b.jsxAttribute(b.jsxIdentifier("className"), b.stringLiteral(newClassName));
      opening.attributes.unshift(newAttr as unknown as JsxAttributeNode);
      return;
    }

    const value = attr.value as { type?: string } | null | undefined;
    if (value && (value.type === "StringLiteral" || value.type === "Literal")) {
      (attr as { value: unknown }).value = b.stringLiteral(newClassName);
      return;
    }
    throw new UnsupportedEditError(
      `className at ${file}:${line} is a computed expression — open the code to edit it safely.`
    );
  });
}

/**
 * Replace the single JSXText child of the element at line:col.
 * Elements with expression children (i18n `t('key')`, interpolations) are
 * rejected — Phase 4 adds catalog-aware editing.
 */
export async function updateJsxText(
  fs: FileSystem,
  file: string,
  line: number,
  col: number,
  newText: string
): Promise<EditResult> {
  const before = await fs.readFile(file);
  const ast = parseSource(before);
  const { element } = findOpeningElement(ast, line, col);
  if (!element) throw new ElementNotFoundError(file, line, col);

  const el = element as {
    children: Array<{ type: string; value?: string; start?: number; end?: number }>;
  };
  const meaningful = el.children.filter(
    (c) => !(c.type === "JSXText" && (c.value ?? "").trim() === "")
  );
  const textNode = meaningful[0];
  if (meaningful.length !== 1 || !textNode || textNode.type !== "JSXText") {
    throw new UnsupportedEditError(
      `Element at ${file}:${line} has mixed or dynamic children — open the code to edit its text.`
    );
  }

  // Splice the raw source at the node's byte range — no reprint, perfect diff.
  // Preserve surrounding whitespace (indentation) inside the text node.
  const start = textNode.start;
  const end = textNode.end;
  if (typeof start !== "number" || typeof end !== "number") {
    throw new UnsupportedEditError(`Element at ${file}:${line}: missing source offsets.`);
  }
  const original = before.slice(start, end);
  const leading = original.match(/^\s*/)?.[0] ?? "";
  const trailing = original.match(/\s*$/)?.[0] ?? "";
  const after =
    before.slice(0, start) + leading + escapeJsxText(newText) + trailing + before.slice(end);
  await fs.writeFile(file, after);
  return { file, before, after };
}

function escapeJsxText(text: string): string {
  return text.replace(/[{<>}]/g, (ch) => {
    switch (ch) {
      case "{":
        return "&#123;";
      case "}":
        return "&#125;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      default:
        return ch;
    }
  });
}

/** Read the source snippet (whole line range) of the element for the code panel. */
export async function readElementCode(
  fs: FileSystem,
  file: string,
  line: number
): Promise<{ code: string; startLine: number }> {
  const source = await fs.readFile(file);
  const lines = source.split("\n");
  const start = Math.max(0, line - 3);
  const end = Math.min(lines.length, line + 7);
  return { code: lines.slice(start, end).join("\n"), startLine: start + 1 };
}
