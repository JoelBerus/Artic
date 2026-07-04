import { makeCommand, type EditorCommand, type TreeNode } from "@artic/protocol";
import { useStudio } from "../store";

function Node(props: {
  node: TreeNode;
  depth: number;
  send: React.MutableRefObject<(cmd: EditorCommand) => void>;
}) {
  const selectedId = useStudio((s) => s.selected?.articId);
  const { node, depth } = props;
  return (
    <>
      <div
        className={`tree-node ${selectedId === node.articId ? "selected" : ""}`}
        data-tag={node.tag}
        data-artic-id={node.articId}
        style={{ paddingLeft: 6 + depth * 14 }}
        onClick={() => props.send.current(makeCommand("editor:select-id", { articId: node.articId }))}
      >
        <span>{node.componentName ?? node.tag}</span>
        <span className="tag">{node.tag}</span>
      </div>
      {node.children.map((c) => (
        <Node key={c.articId + depth} node={c} depth={depth + 1} send={props.send} />
      ))}
    </>
  );
}

export function LayersPanel(props: { send: React.MutableRefObject<(cmd: EditorCommand) => void> }) {
  const tree = useStudio((s) => s.tree);
  return (
    <aside className="panel left">
      <h2>Layers</h2>
      <div className="body">
        {tree.length === 0 && <p className="hint">Waiting for the app…</p>}
        {tree.map((n) => (
          <Node key={n.articId} node={n} depth={0} send={props.send} />
        ))}
      </div>
    </aside>
  );
}
