import { useEffect, useRef, useState } from "react";
import { useStudio } from "../store";

export function ConsolePanel() {
  const entries = useStudio((s) => s.console);
  const set = useStudio((s) => s.set);
  const [filter, setFilter] = useState<"all" | "warn" | "error">("all");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [entries.length]);

  const visible = entries.filter((e) =>
    filter === "all" ? true : filter === "warn" ? e.level === "warn" || e.level === "error" : e.level === "error"
  );

  return (
    <div className="console-panel">
      <div className="code-panel-head">
        <div className="seg" role="group" aria-label="Console filter">
          {(["all", "warn", "error"] as const).map((f) => (
            <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
        <span className="hint">{visible.length} entries</span>
        <div className="spacer" />
        <button onClick={() => set({ console: [] })}>Clear</button>
      </div>
      <div className="console-list">
        {visible.map((e, i) => (
          <div key={e.ts + "-" + i} className={`console-line console-${e.level}`}>
            <span className="console-time">
              {new Date(e.ts).toLocaleTimeString(undefined, { hour12: false })}
            </span>
            <span className="console-text">{e.text}</span>
          </div>
        ))}
        {visible.length === 0 && <p className="hint">No console output yet.</p>}
        <div ref={endRef} />
      </div>
    </div>
  );
}
