import { useEffect, useRef, useState } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { defaultKeymap, history as cmHistory, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, syntaxHighlighting, defaultHighlightStyle } from "@codemirror/language";
import { javascript } from "@codemirror/lang-javascript";
import { oneDark } from "@codemirror/theme-one-dark";
import { parseArticId } from "@artic/protocol";
import { artic } from "../api";
import { useStudio } from "../store";

/**
 * Element code panel: shows the selected element's source file in CodeMirror,
 * scrolled to the element. ⌘S writes the file (recorded in undo history);
 * Vite HMR picks it up like any external edit.
 */
export function CodePanel() {
  const selected = useStudio((s) => s.selected);
  const fsVersion = useStudio((s) => s.fsVersion);
  const set = useStudio((s) => s.set);
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const fileRef = useRef<string | null>(null);
  const [file, setFile] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const save = async () => {
    const view = viewRef.current;
    const path = fileRef.current;
    if (!view || !path) return;
    const res = await artic.writeFile(path, view.state.doc.toString());
    if (!res.ok) {
      set({ error: res.error });
      return;
    }
    setDirty(false);
    const { undo, redo } = await artic.canUndoRedo();
    set({ canUndo: undo, canRedo: redo });
  };

  // (Re)load the file whenever selection targets a different file, or after
  // undo/redo/commit (fsVersion) so the buffer matches disk.
  useEffect(() => {
    const path = selected ? parseArticId(selected.articId).file : null;
    setFile(path);
    fileRef.current = path;
    if (!path || !hostRef.current) {
      viewRef.current?.destroy();
      viewRef.current = null;
      return;
    }
    let cancelled = false;
    void artic.readFile(path).then((res) => {
      if (cancelled || !res.ok || !hostRef.current) return;
      viewRef.current?.destroy();
      const line = selected ? parseArticId(selected.articId).line : 1;
      const state = EditorState.create({
        doc: res.content,
        extensions: [
          lineNumbers(),
          cmHistory(),
          bracketMatching(),
          keymap.of([
            {
              key: "Mod-s",
              run: () => {
                void save();
                return true;
              },
            },
            indentWithTab,
            ...defaultKeymap,
            ...historyKeymap,
          ]),
          javascript({ jsx: true, typescript: true }),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
          oneDark,
          EditorView.updateListener.of((u) => {
            if (u.docChanged) setDirty(true);
          }),
        ],
      });
      const view = new EditorView({ state, parent: hostRef.current });
      viewRef.current = view;
      setDirty(false);
      // Scroll to the element's line.
      const pos = state.doc.line(Math.min(line, state.doc.lines)).from;
      view.dispatch({
        selection: { anchor: pos },
        effects: EditorView.scrollIntoView(pos, { y: "center" }),
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.articId && parseArticId(selected.articId).file, fsVersion]);

  useEffect(() => () => viewRef.current?.destroy(), []);

  return (
    <div className="code-panel">
      <div className="code-panel-head">
        <span className="v">{file ?? "Select an element to open its file"}</span>
        {dirty && <span className="badge warn">unsaved</span>}
        <div className="spacer" />
        {file && (
          <button disabled={!dirty} onClick={() => void save()}>
            Save ⌘S
          </button>
        )}
      </div>
      <div ref={hostRef} className="code-panel-editor" />
    </div>
  );
}
