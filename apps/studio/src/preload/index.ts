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
};

export type StudioApi = typeof api;

contextBridge.exposeInMainWorld("artic", api);
