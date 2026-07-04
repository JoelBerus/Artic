import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { transformAsync } from "@babel/core";
import type { Plugin } from "vite";
import articBabelPlugin from "./babel";

const CLIENT_ROUTE = "/__artic__/client.js";

function clientSource(): string {
  // dist/vite.{js,cjs} sits next to dist/client.iife.js
  const here =
    typeof __dirname !== "undefined" ? __dirname : dirname(fileURLToPath(import.meta.url));
  return readFileSync(resolve(here, "client.iife.js"), "utf8");
}

/**
 * Artic instrumentation plugin for Vite.
 * - Tags JSX host elements with data-artic-id (file:line:col) in dev.
 * - Serves and injects the bridge client script.
 */
export default function artic(): Plugin {
  let root = "";
  let isDev = false;

  return {
    name: "artic",
    enforce: "pre",
    apply: "serve",

    configResolved(config) {
      root = config.root;
      isDev = config.command === "serve";
    },

    async transform(code, id) {
      if (!isDev) return null;
      // Only source JSX/TSX files, never dependencies.
      const [filepath] = id.split("?");
      if (!filepath || !/\.[jt]sx$/.test(filepath) || filepath.includes("/node_modules/")) {
        return null;
      }
      const result = await transformAsync(code, {
        filename: filepath,
        root,
        configFile: false,
        babelrc: false,
        parserOpts: {
          plugins: ["jsx", "typescript"],
        },
        plugins: [[articBabelPlugin, { root }]],
        // Emit JSX untouched apart from our attribute; @vitejs/plugin-react
        // compiles it afterwards (we run with enforce: "pre").
        generatorOpts: { retainLines: true, decoratorsBeforeExport: true },
        sourceMaps: true,
      });
      if (!result?.code) return null;
      return { code: result.code, map: result.map };
    },

    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split("?")[0] === CLIENT_ROUTE) {
          res.setHeader("Content-Type", "application/javascript");
          res.end(clientSource());
          return;
        }
        next();
      });
    },

    transformIndexHtml() {
      if (!isDev) return;
      return [
        {
          tag: "script",
          attrs: { src: CLIENT_ROUTE },
          injectTo: "body",
        },
      ];
    },
  };
}
