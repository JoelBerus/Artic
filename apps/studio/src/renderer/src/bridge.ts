import { useEffect, useRef } from "react";
import { BridgeEventSchema, makeCommand, type EditorCommand } from "@artic/protocol";
import { useStudio } from "./store";

/** Sends commands into the preview iframe (the bridge client listens). */
export function useBridgeChannel(iframeRef: React.RefObject<HTMLIFrameElement>) {
  const sendRef = useRef<(cmd: EditorCommand) => void>(() => {});
  sendRef.current = (cmd) => {
    iframeRef.current?.contentWindow?.postMessage(cmd, "*");
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const parsed = BridgeEventSchema.safeParse(event.data);
      if (!parsed.success) return;
      const msg = parsed.data;
      const { set, mode } = useStudio.getState();

      switch (msg.type) {
        case "bridge:ready": {
          sendRef.current(makeCommand("editor:set-mode", { mode }));
          sendRef.current(makeCommand("editor:request-tree", {}));
          break;
        }
        case "bridge:hover":
          set({ hover: msg.payload });
          break;
        case "bridge:select":
          set({ selected: msg.payload, hover: null });
          break;
        case "bridge:selected-moved": {
          const sel = useStudio.getState().selected;
          if (sel && sel.articId === msg.payload.articId) {
            set({ selected: { ...sel, rect: msg.payload.rect } });
          }
          break;
        }
        case "bridge:tree":
          set({ tree: msg.payload });
          break;
        case "bridge:console":
          useStudio.getState().pushConsole(msg.payload);
          break;
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return sendRef;
}
