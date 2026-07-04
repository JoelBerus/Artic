import type { FileSystem } from "./fs";

export type Bundler = "vite" | "next" | "cra" | "webpack" | "unknown";

export interface ProjectInfo {
  root: string;
  name: string;
  bundler: Bundler;
  devScript: string | null;
  hasTailwind: boolean;
  articEnabled: boolean;
}

const VITE_CONFIGS = ["vite.config.ts", "vite.config.js", "vite.config.mts", "vite.config.mjs"];

export async function detectProject(fs: FileSystem, root: string): Promise<ProjectInfo> {
  const pkgPath = `${root}/package.json`;
  if (!(await fs.exists(pkgPath))) {
    throw new Error(`No package.json found in ${root} — is this a JavaScript project?`);
  }
  const pkg = JSON.parse(await fs.readFile(pkgPath)) as {
    name?: string;
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };

  let bundler: Bundler = "unknown";
  if (deps["next"]) bundler = "next";
  else if (deps["vite"]) bundler = "vite";
  else if (deps["react-scripts"]) bundler = "cra";
  else if (deps["webpack"]) bundler = "webpack";

  const scripts = pkg.scripts ?? {};
  const devScript = scripts["dev"] ? "dev" : scripts["start"] ? "start" : null;

  let viteConfig: string | null = null;
  for (const c of VITE_CONFIGS) {
    if (await fs.exists(`${root}/${c}`)) {
      viteConfig = c;
      break;
    }
  }
  if (bundler === "unknown" && viteConfig) bundler = "vite";

  const articEnabled = Boolean(deps["@artic/bridge"]);

  return {
    root,
    name: pkg.name ?? root.split("/").pop() ?? "project",
    bundler,
    devScript,
    hasTailwind: Boolean(deps["tailwindcss"]),
    articEnabled,
  };
}

export async function findViteConfig(fs: FileSystem, root: string): Promise<string | null> {
  for (const c of VITE_CONFIGS) {
    if (await fs.exists(`${root}/${c}`)) return `${root}/${c}`;
  }
  return null;
}
