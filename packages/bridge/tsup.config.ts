import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { vite: "src/vite.ts", babel: "src/babel.ts" },
    format: ["esm", "cjs"],
    dts: true,
    clean: true,
    external: ["vite"],
  },
  {
    // The client is served as a plain script into the user's app.
    entry: { client: "src/client.ts" },
    format: ["iife"],
    outExtension: () => ({ js: ".iife.js" }),
    platform: "browser",
    minify: false,
  },
]);
