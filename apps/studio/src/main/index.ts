import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import { join } from "node:path";
import { spawn } from "node:child_process";
import {
  detectProject,
  setupViteConfig,
  updateClassName,
  updateJsxText,
  readElementCode,
  EditHistory,
  UnsupportedEditError,
  ElementNotFoundError,
  type ProjectInfo,
} from "@artic/core";
import { parseArticId } from "@artic/protocol";
import { nodeFs } from "./nodefs";
import { DevServerManager } from "./devserver";
import { GitService } from "./git";

const devServer = new DevServerManager();
const history = new EditHistory(nodeFs);
const gitService = new GitService();
let currentProject: ProjectInfo | null = null;

/** Resolve a project-relative path, rejecting escapes outside the root. */
function resolveProjectFile(rel: unknown): string {
  if (!currentProject) throw new Error("No project open.");
  if (typeof rel !== "string" || rel.includes("..") || rel.startsWith("/")) {
    throw new Error("Invalid file path.");
  }
  return join(currentProject.root, rel);
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 1100,
    minHeight: 700,
    title: "Artic",
    backgroundColor: "#0E1116",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: "deny" };
  });

  if (process.env["ELECTRON_RENDERER_URL"]) {
    void win.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    void win.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

// ---------------------------------------------------------------------------
// IPC surface — every handler validates inputs and returns {ok} | {error}.
// ---------------------------------------------------------------------------

type EditKind = "className" | "text";

function resolveArticId(articId: unknown): { abs: string; rel: string; line: number; col: number } {
  if (!currentProject) throw new Error("No project open.");
  if (typeof articId !== "string" || !/^.+:\d+:\d+$/.test(articId)) {
    throw new Error("Invalid element id.");
  }
  const { file, line, col } = parseArticId(articId);
  if (file.includes("..") || file.startsWith("/")) throw new Error("Invalid element path.");
  return { abs: join(currentProject.root, file), rel: file, line, col };
}

function errMessage(e: unknown): string {
  if (e instanceof UnsupportedEditError || e instanceof ElementNotFoundError) return e.message;
  return e instanceof Error ? e.message : String(e);
}

function registerIpc(): void {
  ipcMain.handle("project:open-dialog", async () => {
    const res = await dialog.showOpenDialog({
      title: "Open a React project",
      properties: ["openDirectory"],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    return openProject(res.filePaths[0]);
  });

  ipcMain.handle("project:open-path", (_e, root: unknown) => {
    if (typeof root !== "string") throw new Error("Invalid path.");
    return openProject(root);
  });

  // Auto-open support: `ARTIC_PROJECT=/path/to/project electron .`
  ipcMain.handle("project:initial-path", () => process.env["ARTIC_PROJECT"] ?? null);

  ipcMain.handle("project:setup", async () => {
    if (!currentProject) throw new Error("No project open.");
    const result = await setupViteConfig(nodeFs, currentProject.root);
    if (!currentProject.articEnabled) {
      // Local dev linking; published versions will come from npm.
      const bridgePath = join(app.getAppPath(), "../../packages/bridge");
      await new Promise<void>((resolve, reject) => {
        const child = spawn(
          "npm",
          ["install", "-D", `@artic/bridge@file:${bridgePath}`, "--no-fund", "--no-audit"],
          { cwd: currentProject!.root, stdio: "ignore" }
        );
        child.on("exit", (code) =>
          code === 0 ? resolve() : reject(new Error(`npm install exited ${code}`))
        );
        child.on("error", reject);
      });
    }
    currentProject = await detectProject(nodeFs, currentProject.root);
    return { ...result, project: currentProject };
  });

  ipcMain.handle("server:start", async () => {
    if (!currentProject) throw new Error("No project open.");
    if (!currentProject.devScript) throw new Error("Project has no dev/start script.");
    const url = await devServer.start(currentProject.root, currentProject.devScript);
    return { url };
  });

  ipcMain.handle("server:stop", () => devServer.stop());
  ipcMain.handle("server:status", () => devServer.status);

  ipcMain.handle(
    "edit:apply",
    async (_e, payload: { kind: EditKind; articId: string; value: string }) => {
      try {
        const { abs, rel, line, col } = resolveArticId(payload.articId);
        if (typeof payload.value !== "string") throw new Error("Invalid value.");
        const edit =
          payload.kind === "className"
            ? await updateClassName(nodeFs, abs, line, col, payload.value)
            : await updateJsxText(nodeFs, abs, line, col, payload.value);
        history.record(edit);
        return { ok: true as const, file: rel, line };
      } catch (e) {
        return { ok: false as const, error: errMessage(e) };
      }
    }
  );

  ipcMain.handle("edit:undo", async () => {
    const edit = await history.undo();
    return edit ? relativeEdit(edit.file) : null;
  });
  ipcMain.handle("edit:redo", async () => {
    const edit = await history.redo();
    return edit ? relativeEdit(edit.file) : null;
  });
  ipcMain.handle("edit:can", () => ({ undo: history.canUndo, redo: history.canRedo }));

  ipcMain.handle("element:code", async (_e, articId: string) => {
    try {
      const { abs, line } = resolveArticId(articId);
      return { ok: true as const, ...(await readElementCode(nodeFs, abs, line)) };
    } catch (e) {
      return { ok: false as const, error: errMessage(e) };
    }
  });

  // -------------------------------------------------------------------------
  // Files (code panel)
  // -------------------------------------------------------------------------

  ipcMain.handle("file:read", async (_e, rel: unknown) => {
    try {
      return { ok: true as const, content: await nodeFs.readFile(resolveProjectFile(rel)) };
    } catch (e) {
      return { ok: false as const, error: errMessage(e) };
    }
  });

  ipcMain.handle("file:write", async (_e, payload: { path: unknown; content: unknown }) => {
    try {
      const abs = resolveProjectFile(payload.path);
      if (typeof payload.content !== "string") throw new Error("Invalid content.");
      const before = await nodeFs.readFile(abs);
      if (before === payload.content) return { ok: true as const, changed: false };
      await nodeFs.writeFile(abs, payload.content);
      history.record({ file: abs, before, after: payload.content });
      return { ok: true as const, changed: true };
    } catch (e) {
      return { ok: false as const, error: errMessage(e) };
    }
  });

  // -------------------------------------------------------------------------
  // Git
  // -------------------------------------------------------------------------

  const gitCall = async <T>(fn: () => Promise<T>) => {
    try {
      return { ok: true as const, data: await fn() };
    } catch (e) {
      return { ok: false as const, error: errMessage(e) };
    }
  };

  ipcMain.handle("git:overview", () => gitCall(() => gitService.overview()));
  ipcMain.handle("git:diff", (_e, path?: unknown) =>
    gitCall(() => gitService.diff(typeof path === "string" ? path : undefined))
  );
  ipcMain.handle("git:checkout", (_e, branch: unknown) => {
    if (typeof branch !== "string" || !branch.trim()) throw new Error("Invalid branch.");
    return gitCall(() => gitService.checkout(branch));
  });
  ipcMain.handle("git:create-branch", (_e, branch: unknown) => {
    if (typeof branch !== "string" || !/^[\w./-]+$/.test(branch)) throw new Error("Invalid branch name.");
    return gitCall(() => gitService.createBranch(branch));
  });
  ipcMain.handle("git:commit", (_e, message: unknown) => {
    if (typeof message !== "string") throw new Error("Invalid message.");
    return gitCall(() => gitService.commitAll(message));
  });
  ipcMain.handle("git:discard", (_e, path: unknown) => {
    if (typeof path !== "string") throw new Error("Invalid path.");
    return gitCall(() => gitService.discardFile(path));
  });
}

function relativeEdit(absFile: string): { file: string } {
  const root = currentProject?.root ?? "";
  return { file: absFile.startsWith(root) ? absFile.slice(root.length + 1) : absFile };
}

async function openProject(root: string): Promise<ProjectInfo> {
  await devServer.stop();
  currentProject = await detectProject(nodeFs, root);
  gitService.open(root);
  return currentProject;
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  void devServer.stop();
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  void devServer.stop();
});
