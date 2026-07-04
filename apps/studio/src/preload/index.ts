import { contextBridge, ipcRenderer } from "electron";

/** Typed, allowlisted IPC surface exposed to the renderer. */
const api = {
  openProjectDialog: () => ipcRenderer.invoke("project:open-dialog"),
  openProjectPath: (root: string) => ipcRenderer.invoke("project:open-path", root),
  initialProjectPath: () => ipcRenderer.invoke("project:initial-path"),
  setupProject: () => ipcRenderer.invoke("project:setup"),
  startServer: () => ipcRenderer.invoke("server:start"),
  stopServer: () => ipcRenderer.invoke("server:stop"),
  serverStatus: () => ipcRenderer.invoke("server:status"),
  applyEdit: (payload: { kind: "className" | "text"; articId: string; value: string }) =>
    ipcRenderer.invoke("edit:apply", payload),
  undo: () => ipcRenderer.invoke("edit:undo"),
  redo: () => ipcRenderer.invoke("edit:redo"),
  canUndoRedo: () => ipcRenderer.invoke("edit:can"),
  elementCode: (articId: string) => ipcRenderer.invoke("element:code", articId),
  readFile: (path: string) => ipcRenderer.invoke("file:read", path),
  writeFile: (path: string, content: string) => ipcRenderer.invoke("file:write", { path, content }),
  git: {
    overview: () => ipcRenderer.invoke("git:overview"),
    diff: (path?: string) => ipcRenderer.invoke("git:diff", path),
    checkout: (branch: string) => ipcRenderer.invoke("git:checkout", branch),
    createBranch: (branch: string) => ipcRenderer.invoke("git:create-branch", branch),
    commit: (message: string) => ipcRenderer.invoke("git:commit", message),
    discard: (path: string) => ipcRenderer.invoke("git:discard", path),
  },
};

export type StudioApi = typeof api;

contextBridge.exposeInMainWorld("artic", api);
