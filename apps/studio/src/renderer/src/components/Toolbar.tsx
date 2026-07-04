import { BREAKPOINTS, useStudio } from "../store";
import { artic } from "../api";

export function Toolbar(props: {
  onSetMode: (mode: "test" | "design") => void;
  onUndoRedo: (which: "undo" | "redo") => void;
}) {
  const { project, serverUrl, mode, breakpoint, canUndo, canRedo, set, busy } = useStudio();

  return (
    <div className="toolbar">
      <div className="logo">
        Art<span>ic</span>
      </div>
      <div className="divider" />
      <button
        onClick={async () => {
          const p = await artic.openProjectDialog();
          if (p) useStudio.getState().set({ project: p, serverUrl: null, selected: null, tree: [] });
        }}
      >
        Open project…
      </button>
      {project && <span className="project-name">{project.name}</span>}
      {project && (
        <span className={`badge ${project.articEnabled ? "ok" : "warn"}`}>
          {project.bundler}
          {project.articEnabled ? " · artic" : " · not set up"}
        </span>
      )}
      {busy && <span className="badge">{busy}</span>}

      <div className="spacer" />

      <div className="seg" role="group" aria-label="Mode">
        <button className={mode === "design" ? "active" : ""} onClick={() => props.onSetMode("design")}>
          Design
        </button>
        <button className={mode === "test" ? "active" : ""} onClick={() => props.onSetMode("test")}>
          Test
        </button>
      </div>

      <div className="seg" role="group" aria-label="Breakpoint">
        {BREAKPOINTS.map((bp) => (
          <button
            key={bp.name}
            className={breakpoint.name === bp.name ? "active" : ""}
            title={bp.width ? `${bp.width}px` : "Fill window"}
            onClick={() => set({ breakpoint: bp })}
          >
            {bp.name}
          </button>
        ))}
      </div>

      <div className="divider" />
      <button disabled={!canUndo} onClick={() => props.onUndoRedo("undo")} title="Undo (⌘Z)">
        ↩ Undo
      </button>
      <button disabled={!canRedo} onClick={() => props.onUndoRedo("redo")} title="Redo (⇧⌘Z)">
        ↪ Redo
      </button>
      {serverUrl && <span className="badge ok">{serverUrl}</span>}
    </div>
  );
}
