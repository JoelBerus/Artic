import { useCallback, useRef } from "react";
import { makeCommand, type EditorCommand } from "@artic/protocol";
import { useStudio } from "../store";

/**
 * The live preview: user's dev server in an iframe + the editor-owned
 * overlay that draws Figma-style hover/selection boxes. In design mode the
 * overlay owns the pointer and asks the bridge to hit-test.
 */
export function Preview(props: {
  iframeRef: React.RefObject<HTMLIFrameElement>;
  send: React.MutableRefObject<(cmd: EditorCommand) => void>;
}) {
  const { serverUrl, mode, breakpoint, hover, selected } = useStudio();
  const frameWrapRef = useRef<HTMLDivElement>(null);
  const throttleRef = useRef(0);

  const toFrameCoords = useCallback((e: React.MouseEvent) => {
    const rect = frameWrapRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const onMove = useCallback(
    (e: React.MouseEvent) => {
      const now = performance.now();
      if (now - throttleRef.current < 33) return; // ~30 Hz
      throttleRef.current = now;
      const { x, y } = toFrameCoords(e);
      props.send.current(makeCommand("editor:hit-test", { x, y, intent: "hover" }));
    },
    [props.send, toFrameCoords]
  );

  const onClick = useCallback(
    (e: React.MouseEvent) => {
      const { x, y } = toFrameCoords(e);
      props.send.current(makeCommand("editor:hit-test", { x, y, intent: "select" }));
    },
    [props.send, toFrameCoords]
  );

  if (!serverUrl) return null;

  const designing = mode === "design";

  return (
    <div className="preview-wrap">
      <div
        ref={frameWrapRef}
        className={`preview-frame ${breakpoint.width ? "constrained" : ""}`}
        style={breakpoint.width ? { width: breakpoint.width } : undefined}
      >
        <iframe ref={props.iframeRef} src={serverUrl} title="App preview" />
        <div
          className={`overlay ${designing ? "" : "pass-through"}`}
          onMouseMove={designing ? onMove : undefined}
          onClick={designing ? onClick : undefined}
          onDoubleClick={
            designing
              ? () => {
                  // Double-click = jump straight into text editing.
                  const input = document.getElementById("text-input");
                  if (input) (input as HTMLInputElement).select();
                }
              : undefined
          }
          onMouseLeave={
            designing ? () => useStudio.getState().set({ hover: null }) : undefined
          }
        >
          {designing && hover && hover.articId !== selected?.articId && (
            <div
              className="hover-box"
              style={{
                left: hover.rect.x,
                top: hover.rect.y,
                width: hover.rect.width,
                height: hover.rect.height,
              }}
            >
              <div className="hover-label">
                {hover.componentName ?? hover.tag}
              </div>
            </div>
          )}
          {designing && selected && (
            <div
              className="sel-box"
              style={{
                left: selected.rect.x,
                top: selected.rect.y,
                width: selected.rect.width,
                height: selected.rect.height,
              }}
            >
              <div className="sel-label">
                {selected.componentName ?? selected.tag} · {selected.tag}
              </div>
              <div className="size-label">
                {Math.round(selected.rect.width)} × {Math.round(selected.rect.height)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
