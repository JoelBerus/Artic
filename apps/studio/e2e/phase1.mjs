/**
 * Phase 1 exit-criteria e2e: launch Artic on the demo project, edit text and
 * Tailwind classes visually, verify the writes land as minimal diffs, then
 * undo everything and verify the tree is clean again.
 *
 * Run: node e2e/phase1.mjs [demoPath]
 */
import { _electron as electron } from "playwright";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..");
const demo = process.argv[2] ?? join(here, "../../../../vite-react-tailwind");
const shots = process.env.SHOTS_DIR ?? here;

const HERO = join(demo, "src/components/Hero.tsx");

function gitStatus() {
  return execSync("git status --porcelain -- src", { cwd: demo }).toString().trim();
}

function fail(msg) {
  console.error(`✗ FAIL: ${msg}`);
  process.exitCode = 1;
  throw new Error(msg);
}

function ok(msg) {
  console.log(`✓ ${msg}`);
}

if (gitStatus() !== "") fail(`demo repo not clean before test:\n${gitStatus()}`);
const heroBefore = readFileSync(HERO, "utf8");

const app = await electron.launch({
  args: [appDir],
  env: { ...process.env, ARTIC_PROJECT: demo, NODE_ENV: "production" },
});

try {
  const win = await app.firstWindow();
  win.setDefaultTimeout(60_000);

  // 1. Project auto-opens, dev server starts, preview + layers appear.
  await win.waitForSelector("iframe", { timeout: 60_000 });
  ok("dev server started and preview iframe mounted");
  await win.waitForSelector(".tree-node");
  ok("layers tree received from bridge");
  await win.screenshot({ path: join(shots, "e2e-1-open.png") });

  // 2. Select the hero <p> (single text child) from the layers panel.
  const pNode = win
    .locator('.tree-node[data-tag="p"][data-artic-id*="Hero.tsx"]')
    .first();
  await pNode.click();
  await win.waitForSelector(".sel-box");
  ok("Hero <p> selected — overlay selection box visible");
  await win.screenshot({ path: join(shots, "e2e-2-selected.png") });

  // 3. Edit the text.
  const textInput = win.locator("#text-input");
  await textInput.waitFor();
  await textInput.fill("Acme Analytics convierte eventos en respuestas claras.");
  await textInput.press("Enter");
  await win.waitForTimeout(1200);
  if (!readFileSync(HERO, "utf8").includes("Acme Analytics convierte eventos en respuestas claras.")) {
    fail("text edit did not land in Hero.tsx");
  }
  ok("text edit written to source");

  // 4. Edit font size via the quick control on the <h1> (className edit).
  await win.locator('.tree-node[data-tag="h1"][data-artic-id*="Hero.tsx"]').first().click();
  await win.waitForSelector("#fam-fontSize");
  await win.selectOption("#fam-fontSize", "text-4xl");
  await win.waitForTimeout(1200);
  const afterClass = readFileSync(HERO, "utf8");
  if (!afterClass.includes("text-4xl")) fail("className edit did not land in Hero.tsx");
  ok("className edit written to source");
  await win.screenshot({ path: join(shots, "e2e-3-edited.png") });

  // 5. Diff is minimal: only Hero.tsx, only the two intended lines.
  const changed = gitStatus().split("\n");
  if (changed.length !== 1 || !changed[0].includes("Hero.tsx")) {
    fail(`expected only Hero.tsx changed, got:\n${changed.join("\n")}`);
  }
  const diff = execSync("git diff --unified=0 -- src", { cwd: demo }).toString();
  const removedLines = diff.split("\n").filter((l) => l.startsWith("-") && !l.startsWith("---"));
  const addedLines = diff.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++"));
  // Two edits: h1 className (1→1 line) + p text (2 source lines → 1).
  if (removedLines.length > 3 || addedLines.length > 2) {
    fail(`diff is not minimal (expected ≤3 removed / ≤2 added lines):\n${diff}`);
  }
  ok(`minimal diff confirmed (${removedLines.length} removed / ${addedLines.length} added, only Hero.tsx)`);
  console.log(diff);

  // 6. Undo twice → repo clean again.
  await win.locator("button", { hasText: "Undo" }).click();
  await win.waitForTimeout(400);
  await win.locator("button", { hasText: "Undo" }).click();
  await win.waitForTimeout(600);
  if (readFileSync(HERO, "utf8") !== heroBefore) fail("undo did not restore Hero.tsx");
  if (gitStatus() !== "") fail(`repo not clean after undo:\n${gitStatus()}`);
  ok("undo ×2 restored the original source — clean git tree");

  // 7. Test mode: overlay releases the pointer.
  await win.locator(".seg button", { hasText: "Test" }).click();
  const overlayClass = await win.locator(".overlay").getAttribute("class");
  if (!overlayClass.includes("pass-through")) fail("test mode overlay still captures pointer");
  ok("test mode passes pointer events through");

  console.log("\nPhase 1 exit criteria: PASS");
} finally {
  await app.close();
}
