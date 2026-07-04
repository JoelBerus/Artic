import { useCallback, useEffect, useRef } from "react";
import { makeCommand, parseArticId } from "@artic/protocol";
import { useStudio } from "./store";
import { artic } from "./api";
import { useBridgeChannel } from "./bridge";
import { Toolbar } from "./components/Toolbar";
import { Preview } from "./components/Preview";
import { LayersPanel } from "./components/LayersPanel";
import { PropertiesPanel } from "./components/PropertiesPanel";

export default function App() {
  const { project, serverUrl, error, set } = useStudio();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const send = useBridgeChannel(iframeRef);

  const refreshUndo = useCallback(async () => {
    const { undo, redo } = await artic.canUndoRedo();
    set({ canUndo: undo, canRedo: redo });
  }, [set]);

  const setMode = useCallback(
    (mode: "test" | "design") => {
      set({ mode, hover: null, ...(mode === "test" ? { selected: null } : {}) });
      send.current(makeCommand("editor:set-mode", { mode }));
    },
    [send, set]
  );

  // After a write-back, HMR swaps modules and line numbers may shift; ask the
  // bridge to re-select by file+line so the selection follows the element.
  const reselectAfter = useCallback(
    (file: string, line: number) => {
      window.setTimeout(() => {
        send.current(makeCommand("editor:reselect-file-line", { file, line }));
        send.current(makeCommand("editor:request-tree", {}));
      }, 450);
    },
    [send]
  );

  const onEdit = useCallback(
    async (kind: "className" | "text", value: string) => {
      const selected = useStudio.getState().selected;
      if (!selected) return;
      const res = await artic.applyEdit({ kind, articId: selected.articId, value });
      if (!res.ok) {
        set({ error: res.error ?? "Edit failed" });
        return;
      }
      set({ error: null });
      await refreshUndo();
      reselectAfter(res.file!, res.line!);
    },
    [refreshUndo, reselectAfter, set]
  );

  const onUndoRedo = useCallback(
    async (which: "undo" | "redo") => {
      const res = which === "undo" ? await artic.undo() : await artic.redo();
      await refreshUndo();
      if (res) {
        const sel = useStudio.getState().selected;
        if (sel) {
          const { file, line } = parseArticId(sel.articId);
          if (file === res.file) reselectAfter(file, line);
          else reselectAfter(res.file, 1);
        }
      }
    },
    [refreshUndo, reselectAfter]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        void onUndoRedo(e.shiftKey ? "redo" : "undo");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onUndoRedo]);

  const openAndRun = useCallback(async (path?: string) => {
    let p = useStudio.getState().project;
    if (path) {
      p = await artic.openProjectPath(path);
    } else if (!p) {
      p = await artic.openProjectDialog();
      if (!p) return;
    }
    set({ project: p, serverUrl: null, selected: null, tree: [], error: null });
    try {
      let proj = p;
      if (!p.articEnabled && p.bundler === "vite") {
        set({ busy: "Setting up Artic…" });
        proj = (await artic.setupProject()).project;
        set({ project: proj });
      }
      set({ busy: "Starting dev server…" });
      const { url } = await artic.startServer();
      set({ serverUrl: url, busy: null });
    } catch (e) {
      set({ busy: null, error: e instanceof Error ? e.message : String(e) });
    }
  }, [set]);

  // Auto-open when launched with ARTIC_PROJECT (CLI / e2e).
  useEffect(() => {
    void artic.initialProjectPath().then((path) => {
      if (path && !useStudio.getState().project) void openAndRun(path);
    });
  }, [openAndRun]);

  return (
    <div className="app">
      <Toolbar onSetMode={setMode} onUndoRedo={onUndoRedo} />
      <div className="main">
        {serverUrl ? (
          <>
            <LayersPanel send={send} />
            <Preview iframeRef={iframeRef} send={send} />
            <PropertiesPanel onEdit={onEdit} />
          </>
        ) : (
          <div className="empty">
            <h1>
              Art<span>ic</span>
            </h1>
            <p>
              {project
                ? "Project open — start its dev server to begin."
                : "Open a React project to design on the real, running app."}
            </p>
            <button className="primary" onClick={() => void openAndRun()}>
              {project ? "Run project" : "Open project…"}
            </button>
            {project && !project.articEnabled && project.bundler !== "vite" && (
              <p className="hint">
                {project.bundler} projects aren't supported yet — Phase 1 supports Vite.
              </p>
            )}
          </div>
        )}
      </div>
      {error && (
        <div className="error-bar" role="alert">
          <span>{error}</span>
          <button onClick={() => set({ error: null })}>Dismiss</button>
        </div>
      )}
    </div>
  );
}
