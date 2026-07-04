import { parse as babelParse } from "@babel/parser";
import * as recast from "recast";
import type { FileSystem } from "./fs";
import { findViteConfig } from "./project";

const b = recast.types.builders;

/**
 * `artic setup` for Vite projects: adds the artic() plugin (first position)
 * and its import to vite.config.*. Idempotent; returns the diff summary.
 * The @artic/bridge devDependency install is done by the caller (needs a
 * package manager run, which is a platform concern).
 */
export async function setupViteConfig(
  fs: FileSystem,
  root: string
): Promise<{ file: string; changed: boolean }> {
  const configPath = await findViteConfig(fs, root);
  if (!configPath) throw new Error(`No vite.config.* found in ${root}`);

  const source = await fs.readFile(configPath);
  if (source.includes("@artic/bridge/vite")) {
    return { file: configPath, changed: false };
  }

  const ast = recast.parse(source, {
    parser: {
      parse: (src: string) =>
        babelParse(src, { sourceType: "module", plugins: ["typescript"], tokens: true }),
    },
  });

  const program = ast.program as {
    body: Array<{ type: string }>;
  };

  // import artic from "@artic/bridge/vite";
  const importDecl = b.importDeclaration(
    [b.importDefaultSpecifier(b.identifier("artic"))],
    b.stringLiteral("@artic/bridge/vite")
  );
  let lastImportIdx = -1;
  program.body.forEach((s, i) => {
    if (s.type === "ImportDeclaration") lastImportIdx = i;
  });
  program.body.splice(lastImportIdx + 1, 0, importDecl as unknown as { type: string });

  // plugins: [artic(), ...existing]
  let injected = false;
  recast.types.visit(ast, {
    visitObjectProperty(path) {
      const key = path.node.key as { type: string; name?: string };
      if (key.type === "Identifier" && key.name === "plugins") {
        const value = path.node.value as { type: string; elements?: unknown[] };
        if (value.type === "ArrayExpression" && value.elements) {
          value.elements.unshift(b.callExpression(b.identifier("artic"), []));
          injected = true;
          return false;
        }
      }
      this.traverse(path);
      return undefined;
    },
  });
  if (!injected) {
    throw new Error(
      `${configPath}: could not find a plugins array to inject artic() — add it manually.`
    );
  }

  await fs.writeFile(configPath, recast.print(ast).code);
  return { file: configPath, changed: true };
}
