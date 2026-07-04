import { spawn, type ChildProcess } from "node:child_process";

export interface DevServerStatus {
  running: boolean;
  url: string | null;
  logTail: string[];
}

const URL_RE = /https?:\/\/(?:localhost|127\.0\.0\.1):(\d+)\/?/;
// eslint-disable-next-line no-control-regex
const ANSI_RE = /\[[0-9;]*m/g;

/**
 * Launches the project's dev script and resolves once the local URL appears
 * in its output. One server per studio window for Phase 1.
 */
export class DevServerManager {
  private child: ChildProcess | null = null;
  private url: string | null = null;
  private log: string[] = [];

  get status(): DevServerStatus {
    return { running: this.child !== null, url: this.url, logTail: this.log.slice(-50) };
  }

  async start(root: string, script: string): Promise<string> {
    await this.stop();

    const child = spawn("npm", ["run", script], {
      cwd: root,
      env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1", BROWSER: "none" },
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    this.child = child;
    this.url = null;
    this.log = [];

    return new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(() => {
        void this.stop();
        reject(
          new Error(`Dev server did not report a local URL within 30s.\n${this.log.join("\n")}`)
        );
      }, 30_000);

      const onData = (chunk: Buffer) => {
        const text = chunk.toString().replace(ANSI_RE, "");
        for (const line of text.split("\n")) {
          if (line.trim()) this.log.push(line.trimEnd());
        }
        const m = text.match(URL_RE);
        if (m && !this.url) {
          this.url = `http://localhost:${m[1]}`;
          clearTimeout(timeout);
          resolve(this.url);
        }
      };
      child.stdout?.on("data", onData);
      child.stderr?.on("data", onData);
      child.on("exit", (code) => {
        this.child = null;
        if (!this.url) {
          clearTimeout(timeout);
          reject(new Error(`Dev server exited (code ${code}).\n${this.log.slice(-20).join("\n")}`));
        }
      });
      child.on("error", (err) => {
        clearTimeout(timeout);
        this.child = null;
        reject(err);
      });
    });
  }

  async stop(): Promise<void> {
    const child = this.child;
    this.child = null;
    this.url = null;
    if (!child || child.pid === undefined) return;
    try {
      // Negative pid kills the whole process group (vite + esbuild workers).
      process.kill(-child.pid, "SIGTERM");
    } catch {
      try {
        child.kill("SIGTERM");
      } catch {
        /* already gone */
      }
    }
  }
}
