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
  readFile: (path: string) => Promise<{ ok: true; content: string } | { ok: false; error: string }>;
  writeFile: (
    path: string,
    content: string
  ) => Promise<{ ok: true; changed: boolean } | { ok: false; error: string }>;
  git: {
    overview: () => Promise<GitResult<GitOverview>>;
    diff: (path?: string) => Promise<GitResult<string>>;
    checkout: (branch: string) => Promise<GitResult<void>>;
    createBranch: (branch: string) => Promise<GitResult<void>>;
    commit: (message: string) => Promise<GitResult<{ hash: string }>>;
    discard: (path: string) => Promise<GitResult<void>>;
  };
}

export type GitResult<T> = { ok: true; data: T } | { ok: false; error: string };

export interface GitOverview {
  isRepo: boolean;
  branch: string | null;
  branches: string[];
  files: { path: string; code: string }[];
  ahead: number;
  behind: number;
  lastCommits: { hash: string; message: string; date: string }[];
}

export const artic: StudioApi = (window as unknown as { artic: StudioApi }).artic;
