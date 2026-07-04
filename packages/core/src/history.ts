import type { FileSystem } from "./fs";
import type { EditResult } from "./code";

/**
 * Undo/redo as a stack of whole-file snapshots. Every visual edit is one
 * entry; undo restores `before`, redo restores `after`. Snapshots are cheap
 * at source-file sizes and immune to codemod-inverse bugs.
 */
export class EditHistory {
  private undoStack: EditResult[] = [];
  private redoStack: EditResult[] = [];

  constructor(private fs: FileSystem) {}

  record(edit: EditResult): void {
    this.undoStack.push(edit);
    this.redoStack = [];
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }
  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  async undo(): Promise<EditResult | null> {
    const edit = this.undoStack.pop();
    if (!edit) return null;
    await this.fs.writeFile(edit.file, edit.before);
    this.redoStack.push(edit);
    return edit;
  }

  async redo(): Promise<EditResult | null> {
    const edit = this.redoStack.pop();
    if (!edit) return null;
    await this.fs.writeFile(edit.file, edit.after);
    this.undoStack.push(edit);
    return edit;
  }
}
