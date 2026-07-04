import { useCallback, useEffect, useState } from "react";
import { artic, type GitOverview } from "../api";
import { useStudio } from "../store";

const CODE_LABEL: Record<string, string> = {
  "??": "U", // untracked
  " M": "M",
  "M ": "M",
  MM: "M",
  "A ": "A",
  " D": "D",
  "D ": "D",
};

export function GitPanel() {
  const { fsVersion, set } = useStudio();
  const [overview, setOverview] = useState<GitOverview | null>(null);
  const [diff, setDiff] = useState<string | null>(null);
  const [diffPath, setDiffPath] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [newBranch, setNewBranch] = useState(false);
  const [branchName, setBranchName] = useState("");

  const refresh = useCallback(async () => {
    const res = await artic.git.overview();
    if (res.ok) setOverview(res.data);
    else set({ error: res.error });
  }, [set]);

  useEffect(() => {
    void refresh();
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
  }, [refresh, fsVersion]);

  const showDiff = async (path?: string) => {
    const res = await artic.git.diff(path);
    if (res.ok) {
      setDiff(res.data || "(no changes vs HEAD)");
      setDiffPath(path ?? null);
    } else set({ error: res.error });
  };

  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    const res = await fn();
    if (!res.ok) set({ error: res.error ?? "Git error" });
    setDiff(null);
    setDiffPath(null);
    await refresh();
    set({ fsVersion: useStudio.getState().fsVersion + 1 });
  };

  if (!overview) return <div className="body"><p className="hint">Loading git…</p></div>;
  if (!overview.isRepo) {
    return <div className="body"><p className="hint">This project is not a git repository.</p></div>;
  }

  return (
    <div className="body">
      <section>
        <label htmlFor="branch-select">Branch</label>
        <div style={{ display: "flex", gap: 4, padding: "0 4px" }}>
          <select
            id="branch-select"
            style={{ flex: 1, minWidth: 0 }}
            value={overview.branch ?? ""}
            onChange={(e) => void act(() => artic.git.checkout(e.target.value))}
          >
            {overview.branches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <button title="New branch" onClick={() => setNewBranch((v) => !v)}>
            +
          </button>
        </div>
        {newBranch && (
          <div style={{ display: "flex", gap: 4, padding: "6px 4px 0" }}>
            <input
              style={{ flex: 1, minWidth: 0 }}
              placeholder="new-branch-name"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && branchName.trim()) {
                  void act(() => artic.git.createBranch(branchName.trim()));
                  setNewBranch(false);
                  setBranchName("");
                }
              }}
            />
          </div>
        )}
      </section>

      <section>
        <label>Changes ({overview.files.length})</label>
        {overview.files.length === 0 && <p className="hint">Working tree clean.</p>}
        {overview.files.map((f) => (
          <div key={f.path} className="git-file">
            <button className="linkish" title="Show diff" onClick={() => void showDiff(f.path)}>
              <span className={`git-code git-${(CODE_LABEL[f.code] ?? "M").toLowerCase()}`}>
                {CODE_LABEL[f.code] ?? f.code.trim()}
              </span>
              <span className="git-path">{f.path}</span>
            </button>
            {!f.code.includes("?") && (
              <button
                className="git-discard"
                title="Discard changes"
                onClick={() => void act(() => artic.git.discard(f.path))}
              >
                ⌫
              </button>
            )}
          </div>
        ))}
        {overview.files.length > 0 && (
          <div style={{ padding: "6px 4px 0" }}>
            <button onClick={() => void showDiff()}>View full diff</button>
          </div>
        )}
      </section>

      {overview.files.length > 0 && (
        <section>
          <label htmlFor="commit-msg">Commit</label>
          <textarea
            id="commit-msg"
            rows={2}
            style={{ width: "100%" }}
            placeholder="Commit message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <div style={{ padding: "4px 4px 0" }}>
            <button
              className="primary"
              disabled={!message.trim()}
              onClick={() => {
                void act(() => artic.git.commit(message.trim()));
                setMessage("");
              }}
            >
              Commit all
            </button>
          </div>
        </section>
      )}

      {diff !== null && (
        <section>
          <label>Diff {diffPath ? `— ${diffPath}` : "(all)"}</label>
          <pre className="code-block diff-block">
            {diff.split("\n").map((l, i) => (
              <span
                key={i}
                className={
                  l.startsWith("+") && !l.startsWith("+++")
                    ? "diff-add"
                    : l.startsWith("-") && !l.startsWith("---")
                      ? "diff-del"
                      : l.startsWith("@@")
                        ? "diff-hunk"
                        : undefined
                }
              >
                {l}
                {"\n"}
              </span>
            ))}
          </pre>
        </section>
      )}

      <section>
        <label>Recent commits</label>
        {overview.lastCommits.map((c) => (
          <div key={c.hash} className="kv" style={{ gridTemplateColumns: "58px 1fr" }}>
            <span className="k">{c.hash}</span>
            <span className="v" title={c.message}>
              {c.message}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
