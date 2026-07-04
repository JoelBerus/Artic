import { useEffect, useState } from "react";
import { useStudio } from "../store";
import {
  BG_COLORS,
  FAMILIES,
  SWATCH_CSS,
  TEXT_COLORS,
  currentToken,
  setColor,
  setToken,
} from "../tailwind";

export function PropertiesPanel(props: {
  onEdit: (kind: "className" | "text", value: string) => void;
}) {
  const selected = useStudio((s) => s.selected);
  const [classDraft, setClassDraft] = useState("");
  const [textDraft, setTextDraft] = useState("");

  useEffect(() => {
    setClassDraft(selected?.className ?? "");
    setTextDraft(selected?.text?.trim() ?? "");
  }, [selected?.articId, selected?.className, selected?.text]);

  const liveProps: Record<string, string> = (() => {
    try {
      return selected?.props ? (JSON.parse(selected.props) as Record<string, string>) : {};
    } catch {
      return {};
    }
  })();

  if (!selected) {
    return (
      <aside className="panel right">
        <h2>Properties</h2>
        <div className="body">
          <p className="hint">Select an element in Design mode.</p>
        </div>
      </aside>
    );
  }

  const applyClasses = (next: string) => {
    setClassDraft(next);
    props.onEdit("className", next.trim());
  };

  return (
    <aside className="panel right">
      <h2>Properties</h2>
      <div className="body">
        <section className="kv">
          <span className="k">Element</span>
          <span className="v">
            {selected.componentName ?? selected.tag} &lt;{selected.tag}&gt;
          </span>
          <span className="k">Source</span>
          <span className="v" title={selected.articId}>
            {selected.articId}
          </span>
          <span className="k">Size</span>
          <span className="v">
            {Math.round(selected.rect.width)} × {Math.round(selected.rect.height)} px
          </span>
        </section>

        {selected.text !== null && (
          <section>
            <label htmlFor="text-input">Text</label>
            <input
              id="text-input"
              style={{ width: "100%" }}
              value={textDraft}
              onChange={(e) => setTextDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") props.onEdit("text", textDraft);
              }}
              onBlur={() => {
                if (textDraft !== (selected.text?.trim() ?? "")) props.onEdit("text", textDraft);
              }}
            />
          </section>
        )}

        <section>
          <label htmlFor="class-input">Tailwind classes</label>
          <textarea
            id="class-input"
            rows={3}
            style={{ width: "100%" }}
            value={classDraft}
            onChange={(e) => setClassDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) applyClasses(classDraft);
            }}
            onBlur={() => {
              if (classDraft.trim() !== selected.className.trim()) applyClasses(classDraft);
            }}
          />
          <p className="hint">⌘⏎ or blur to apply</p>
        </section>

        {Object.entries(FAMILIES).map(([key, family]) => (
          <section key={key}>
            <label htmlFor={`fam-${key}`}>{family.label}</label>
            <select
              id={`fam-${key}`}
              style={{ width: "100%" }}
              value={currentToken(classDraft, family) ?? ""}
              onChange={(e) =>
                applyClasses(setToken(classDraft, family, e.target.value || null))
              }
            >
              <option value="">—</option>
              {family.options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </section>
        ))}

        <section>
          <label>Text color</label>
          <div className="swatches">
            {TEXT_COLORS.map((c) => (
              <button
                key={c}
                className="swatch"
                title={c}
                style={{ background: SWATCH_CSS[c] }}
                onClick={() => applyClasses(setColor(classDraft, "text", c))}
              />
            ))}
          </div>
          <label>Background</label>
          <div className="swatches">
            {BG_COLORS.map((c) => (
              <button
                key={c}
                className="swatch"
                title={c}
                style={{ background: SWATCH_CSS[c] }}
                onClick={() => applyClasses(setColor(classDraft, "bg", c))}
              />
            ))}
          </div>
        </section>

        {selected.ownerName && Object.keys(liveProps).length > 0 && (
          <section>
            <label>
              Props · <span style={{ color: "var(--accent)" }}>{selected.ownerName}</span> (live)
            </label>
            <div className="kv">
              {Object.entries(liveProps).map(([k, v]) => (
                <span key={"k" + k} className="k" style={{ display: "contents" }}>
                  <span className="k">{k}</span>
                  <span className="v" title={v}>
                    {v}
                  </span>
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
