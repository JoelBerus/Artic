import { simpleGit, type SimpleGit } from "simple-git";

export interface GitFileStatus {
  path: string;
  /** Porcelain XY code, e.g. " M", "??", "A ". */
  code: string;
}

export interface GitOverview {
  isRepo: boolean;
  branch: string | null;
  branches: string[];
  files: GitFileStatus[];
  ahead: number;
  behind: number;
  lastCommits: { hash: string; message: string; date: string }[];
}

/** Git operations for the open project. All methods are read-only except checkout/createBranch/commit/discard. */
export class GitService {
  private git: SimpleGit | null = null;
  private root: string | null = null;

  open(root: string): void {
    this.root = root;
    this.git = simpleGit({ baseDir: root });
  }

  private require(): SimpleGit {
    if (!this.git) throw new Error("No project open.");
    return this.git;
  }

  async overview(): Promise<GitOverview> {
    const git = this.require();
    if (!(await git.checkIsRepo())) {
      return { isRepo: false, branch: null, branches: [], files: [], ahead: 0, behind: 0, lastCommits: [] };
    }
    const [status, branches, log] = await Promise.all([
      git.status(),
      git.branchLocal(),
      git.log({ maxCount: 8 }).catch(() => ({ all: [] as { hash: string; message: string; date: string }[] })),
    ]);
    return {
      isRepo: true,
      branch: status.current,
      branches: branches.all,
      files: status.files.map((f) => ({
        path: f.path,
        code: `${f.index}${f.working_dir}`,
      })),
      ahead: status.ahead,
      behind: status.behind,
      lastCommits: log.all.map((c) => ({
        hash: c.hash.slice(0, 7),
        message: c.message,
        date: c.date,
      })),
    };
  }

  async diff(path?: string): Promise<string> {
    const git = this.require();
    // Includes staged + unstaged so the panel shows everything pending.
    const args = ["HEAD"];
    if (path) args.push("--", path);
    try {
      return await git.diff(args);
    } catch {
      // Repos without a commit yet.
      return git.diff();
    }
  }

  async checkout(branch: string): Promise<void> {
    await this.require().checkout(branch);
  }

  async createBranch(branch: string): Promise<void> {
    await this.require().checkoutLocalBranch(branch);
  }

  async commitAll(message: string): Promise<{ hash: string }> {
    if (!message.trim()) throw new Error("Commit message is required.");
    const git = this.require();
    await git.add(["-A"]);
    const res = await git.commit(message);
    return { hash: res.commit };
  }

  async discardFile(path: string): Promise<void> {
    const git = this.require();
    const status = await git.status();
    const entry = status.files.find((f) => f.path === path);
    if (!entry) return;
    if (entry.index === "?" || entry.working_dir === "?") {
      throw new Error("Refusing to delete an untracked file from the git panel.");
    }
    await git.checkout(["--", path]);
  }
}
