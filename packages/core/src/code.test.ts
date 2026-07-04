import { describe, expect, it } from "vitest";
import type { FileSystem } from "./fs";
import {
  updateClassName,
  updateJsxText,
  UnsupportedEditError,
  ElementNotFoundError,
} from "./code";
import { setupViteConfig } from "./setup";
import { EditHistory } from "./history";

function memFs(files: Record<string, string>): FileSystem & { files: Record<string, string> } {
  return {
    files,
    async readFile(p) {
      if (!(p in files)) throw new Error(`ENOENT ${p}`);
      return files[p]!;
    },
    async writeFile(p, c) {
      files[p] = c;
    },
    async exists(p) {
      return p in files;
    },
  };
}

const BUTTON = `import React from "react";

export default function Hero() {
  return (
    <section className="px-6 pt-20 text-center">
      <h1 className="text-5xl font-bold">Hello</h1>
      <p>
        Some longer copy that must not change.
      </p>
      <button className={dynamic ? "a" : "b"}>Go</button>
      <span>Mixed {count} children</span>
    </section>
  );
}
`;

// Locations mirror what the babel plugin injects (1-based line, 0-based col).
const SECTION_LOC = { line: 5, col: 4 };
const H1_LOC = { line: 6, col: 6 };
const BUTTON_LOC = { line: 10, col: 6 };
const SPAN_LOC = { line: 11, col: 6 };

describe("updateClassName", () => {
  it("replaces only the className string, byte-for-byte elsewhere", async () => {
    const fs = memFs({ "Hero.tsx": BUTTON });
    await updateClassName(fs, "Hero.tsx", H1_LOC.line, H1_LOC.col, "text-6xl font-bold");
    const after = fs.files["Hero.tsx"]!;
    expect(after).toContain('className="text-6xl font-bold"');
    // Minimal diff: everything else identical.
    expect(after.replace('className="text-6xl font-bold"', 'className="text-5xl font-bold"')).toBe(
      BUTTON
    );
  });

  it("adds className when missing", async () => {
    const fs = memFs({ "Hero.tsx": BUTTON });
    await updateClassName(fs, "Hero.tsx", 7, 6, "text-sm"); // <p>
    expect(fs.files["Hero.tsx"]).toContain('<p className="text-sm">');
  });

  it("rejects computed className (never guess)", async () => {
    const fs = memFs({ "Hero.tsx": BUTTON });
    await expect(
      updateClassName(fs, "Hero.tsx", BUTTON_LOC.line, BUTTON_LOC.col, "x")
    ).rejects.toBeInstanceOf(UnsupportedEditError);
    expect(fs.files["Hero.tsx"]).toBe(BUTTON); // untouched
  });

  it("errors when the location no longer matches", async () => {
    const fs = memFs({ "Hero.tsx": BUTTON });
    await expect(updateClassName(fs, "Hero.tsx", 99, 0, "x")).rejects.toBeInstanceOf(
      ElementNotFoundError
    );
  });
});

describe("updateJsxText", () => {
  it("replaces single text child preserving whitespace", async () => {
    const fs = memFs({ "Hero.tsx": BUTTON });
    await updateJsxText(fs, "Hero.tsx", H1_LOC.line, H1_LOC.col, "Hola");
    expect(fs.files["Hero.tsx"]).toContain(">Hola</h1>");
  });

  it("preserves indentation of multi-line text", async () => {
    const fs = memFs({ "Hero.tsx": BUTTON });
    await updateJsxText(fs, "Hero.tsx", 7, 6, "New copy.");
    expect(fs.files["Hero.tsx"]).toContain("\n        New copy.\n      </p>");
  });

  it("rejects mixed/dynamic children", async () => {
    const fs = memFs({ "Hero.tsx": BUTTON });
    await expect(
      updateJsxText(fs, "Hero.tsx", SPAN_LOC.line, SPAN_LOC.col, "x")
    ).rejects.toBeInstanceOf(UnsupportedEditError);
  });

  it("section (wrapper with element children) is rejected", async () => {
    const fs = memFs({ "Hero.tsx": BUTTON });
    await expect(
      updateJsxText(fs, "Hero.tsx", SECTION_LOC.line, SECTION_LOC.col, "x")
    ).rejects.toBeInstanceOf(UnsupportedEditError);
  });
});

describe("setupViteConfig", () => {
  const CONFIG = `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
});
`;

  it("injects import and plugin in first position", async () => {
    const fs = memFs({ "/proj/vite.config.ts": CONFIG, "/proj/package.json": "{}" });
    const res = await setupViteConfig(fs, "/proj");
    expect(res.changed).toBe(true);
    const out = fs.files["/proj/vite.config.ts"]!;
    expect(out).toContain('import artic from "@artic/bridge/vite";');
    expect(out).toContain("plugins: [artic(), react()]");
  });

  it("is idempotent", async () => {
    const fs = memFs({ "/proj/vite.config.ts": CONFIG, "/proj/package.json": "{}" });
    await setupViteConfig(fs, "/proj");
    const once = fs.files["/proj/vite.config.ts"]!;
    const res2 = await setupViteConfig(fs, "/proj");
    expect(res2.changed).toBe(false);
    expect(fs.files["/proj/vite.config.ts"]).toBe(once);
  });
});

describe("EditHistory", () => {
  it("undo restores before, redo restores after", async () => {
    const fs = memFs({ "a.tsx": "AFTER" });
    const h = new EditHistory(fs);
    h.record({ file: "a.tsx", before: "BEFORE", after: "AFTER" });
    await h.undo();
    expect(fs.files["a.tsx"]).toBe("BEFORE");
    await h.redo();
    expect(fs.files["a.tsx"]).toBe("AFTER");
  });
});
