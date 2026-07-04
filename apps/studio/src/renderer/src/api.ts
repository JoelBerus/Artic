import type { ProjectInfo } from "@artic/core";

export interface EditResponse {
  ok: boolean;
  file?: string;
  line?: number;
  error?: string;
}

export interface StudioApi {
  openProjectDialog: () => Promise<ProjectInfo | null>;
  openProjectPath: (root: string) => Promise<ProjectInfo>;
  initialProjectPath: () => Promise<string | null>;
  setupProject: () => Promise<{ file: string; changed: boolean; project: ProjectInfo }>;
  startServer: () => Promise<{ url: string }>;
  stopServer: () => Promise<void>;
  serverStatus: () => Promise<{ running: boolean; url: string | null; logTail: string[] }>;
  applyEdit: (payload: {
    kind: "className" | "text";
    articId: string;
    value: string;
  }) => Promise<EditResponse>;
  undo: () => Promise<{ file: string } | null>;
  redo: () => Promise<{ file: string } | null>;
  canUndoRedo: () => Promise<{ undo: boolean; redo: boolean }>;
  elementCode: (
    articId: string
  ) => Promise<{ ok: true; code: string; startLine: number } | { ok: false; error: string }>;
}

export const artic: StudioApi = (window as unknown as { artic: StudioApi }).artic;
