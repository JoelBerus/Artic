import { create } from "zustand";
import type { ProjectInfo } from "@artic/core";
import type { ElementRef, TreeNode } from "@artic/protocol";

export type Mode = "test" | "design";

export interface Breakpoint {
  name: string;
  width: number | null; // null = fill
}

export const BREAKPOINTS: Breakpoint[] = [
  { name: "Fill", width: null },
  { name: "Mobile", width: 375 },
  { name: "Tablet", width: 768 },
  { name: "Desktop", width: 1280 },
];

export interface ConsoleEntry {
  level: "log" | "info" | "warn" | "error";
  text: string;
  ts: number;
}

export type LeftTab = "layers" | "git";
export type DockTab = "code" | "console" | null;

interface StudioState {
  project: ProjectInfo | null;
  serverUrl: string | null;
  busy: string | null;
  error: string | null;
  mode: Mode;
  breakpoint: Breakpoint;
  hover: ElementRef | null;
  selected: ElementRef | null;
  tree: TreeNode[];
  canUndo: boolean;
  canRedo: boolean;
  leftTab: LeftTab;
  dockTab: DockTab;
  console: ConsoleEntry[];
  /** Bumped after undo/redo/commit so panels refetch file/git state. */
  fsVersion: number;

  set: (partial: Partial<StudioState>) => void;
  select: (el: ElementRef | null) => void;
  pushConsole: (entry: ConsoleEntry) => void;
}

export const useStudio = create<StudioState>((set) => ({
  project: null,
  serverUrl: null,
  busy: null,
  error: null,
  mode: "design",
  breakpoint: BREAKPOINTS[0]!,
  hover: null,
  selected: null,
  tree: [],
  canUndo: false,
  canRedo: false,
  leftTab: "layers",
  dockTab: null,
  console: [],
  fsVersion: 0,

  set: (partial) => set(partial),
  select: (el) => set({ selected: el, hover: null }),
  pushConsole: (entry) =>
    set((s) => ({ console: [...s.console.slice(-499), entry] })),
}));
