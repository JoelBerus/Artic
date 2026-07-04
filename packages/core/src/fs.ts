/**
 * Injected platform interfaces (ADR-0001): core never touches Node APIs
 * directly. apps/studio provides implementations backed by node:fs.
 */
export interface FileSystem {
  readFile(path: string): Promise<string>;
  writeFile(path: string, content: string): Promise<void>;
  exists(path: string): Promise<boolean>;
}
