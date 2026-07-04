/**
 * Phase 2 e2e: git panel (status → diff → commit), console proxy, code panel
 * (CodeMirror load + edit + ⌘S save), and live fiber props.
 *
 * Runs against a throwaway copy of the demo project so commits never touch
 * the real repo. Run: node e2e/phase2.mjs [demoPath]
 */
import { _electron as electron } from "playwright";
import { execSync } from "node:child_process";
import { readFileSync, rmSync, cpSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..");
const source = process.argv[2] ?? join(here, "../../../../vite-react-tailwind");
const shots = process.env.SHOTS_DIR ?? here;

function fail(msg) {
  console.error(`✗ FAIL: ${msg}`);
  process.exitCode = 1;
  throw new Error(msg);
}
function ok(msg) {
  console.log(`✓ ${msg}`);
}

// Throwaway copy (dereference the @artic/bridge symlink so it survives the move).
const demo = mkdtempSync(join(tmpdir(), "artic-e2e-"));
console.log(`· copying demo to ${demo}`);
cpSync(source, demo, { recursive: true, dereference: true });
const git = (cmd) => execSync(`git ${cmd}`, { cwd: demo }).toString().trim();
git("config user.email e2e@artic.dev");
git("config user.name Artic E2E");

const app = await electron.launch({
  args: [appDir],
  env: { ...process.env, ARTIC_PROJECT: demo, NODE_ENV: "production" },
});

try {
  const win = await app.firstWindow();
  win.setDefaultTimeout(60_000);
  await win.waitForSelector("iframe");
  await win.waitForSelector(".tree-node");
  ok("app open on temp copy, preview + tree ready");

  // --- Live props via fiber -------------------------------------------------
  await win.locator('.tree-node[data-tag="h3"][data-artic-id*="FeatureCard.tsx"]').first().click();
  await win.waitForSelector(".sel-box");
  const propsSection = win.locator(".panel.right", { hasText: "Props · FeatureCard" });
  if ((await propsSection.count()) === 0) fail("live props for FeatureCard not shown");
  const panelText = await win.locator(".panel.right").innerText();
  if (!panelText.includes("One-line setup")) fail("prop value 'One-line setup' not shown");
  ok("live props (FeatureCard.title) visible in properties panel");

  // --- Console proxy ----------------------------------------------------------
  await win.locator(".dock-tabs button", { hasText: "Console" }).click();
  const frame = win.frames().find((f) => f.url().includes("localhost"));
  if (!frame) fail("preview frame not found");
  await frame.evaluate(() => {
    console.log("hola artic", { plan: "phase-2" });
    console.error("boom controlado");
  });
  await win.waitForSelector(".console-line.console-error");
  const consoleText = await win.locator(".console-list").innerText();
  if (!consoleText.includes("hola artic") || !consoleText.includes("plan: phase-2")) {
    fail(`console proxy missing entries:\n${consoleText}`);
  }
  ok("console proxy mirrors app logs (objects serialized) and errors");
  await win.screenshot({ path: join(shots, "e2e2-1-console.png") });

  // --- Edit via properties, then git panel -----------------------------------
  await win.locator('.tree-node[data-tag="h1"][data-artic-id*="Hero.tsx"]').first().click();
  await win.waitForSelector("#fam-fontSize");
  await win.selectOption("#fam-fontSize", "text-4xl");
  await win.waitForTimeout(1200);
  if (!readFileSync(join(demo, "src/components/Hero.tsx"), "utf8").includes("text-4xl")) {
    fail("className edit did not land");
  }
  ok("visual edit written to temp copy");

  await win.locator(".panel-tabs button", { hasText: "Git" }).first().click();
  await win.waitForSelector(".git-file");
  const changed = await win.locator(".git-path").allInnerTexts();
  if (!changed.some((p) => p.includes("Hero.tsx"))) fail(`git panel changes: ${changed}`);
  ok("git panel lists Hero.tsx as modified");

  await win.locator(".git-file .linkish").first().click();
  await win.waitForSelector(".diff-add");
  const diffText = await win.locator(".diff-block").innerText();
  if (!diffText.includes("text-4xl")) fail("diff view does not show the class change");
  ok("inline diff shows the intended change");
  await win.screenshot({ path: join(shots, "e2e2-2-git.png") });

  await win.locator("#commit-msg").fill("style: bump hero to text-4xl (from Artic)");
  await win.locator("button", { hasText: "Commit all" }).click();
  await win.waitForTimeout(800);
  if (git("status --porcelain") !== "") fail(`tree not clean after commit:\n${git("status --porcelain")}`);
  if (!git("log -1 --pretty=%s").includes("bump hero")) fail("commit message not in git log");
  ok("commit from the git panel — clean tree, message in log");

  // --- Branch create + switch -------------------------------------------------
  await win.locator(".panel.left button", { hasText: "+" }).click();
  await win.locator('input[placeholder="new-branch-name"]').fill("design/hero-tweaks");
  await win.locator('input[placeholder="new-branch-name"]').press("Enter");
  await win.waitForTimeout(800);
  if (git("branch --show-current") !== "design/hero-tweaks") {
    fail(`branch switch failed, on: ${git("branch --show-current")}`);
  }
  ok("created and switched to design/hero-tweaks from the panel");

  // --- Code panel: CodeMirror loads file, edit + save ------------------------
  await win.locator(".panel-tabs button", { hasText: "Layers" }).click();
  await win.locator('.tree-node[data-tag="h1"][data-artic-id*="Hero.tsx"]').first().click();
  await win.locator(".dock-tabs button", { hasText: "Code" }).click();
  await win.waitForSelector(".cm-content");
  const cmText = await win.locator(".cm-content").innerText();
  if (!cmText.includes("Understand your users")) fail("CodeMirror did not load Hero.tsx");
  ok("code panel loads the element's file, scrolled to the element");

  // Type a marker comment at the top of the file and save with ⌘S.
  await win.locator(".cm-content").click();
  await win.keyboard.press(process.platform === "darwin" ? "Meta+ArrowUp" : "Control+Home");
  await win.keyboard.type("// edited from Artic code panel\n");
  await win.keyboard.press(process.platform === "darwin" ? "Meta+s" : "Control+s");
  await win.waitForTimeout(600);
  if (!readFileSync(join(demo, "src/components/Hero.tsx"), "utf8").startsWith("// edited from Artic code panel")) {
    fail("⌘S did not persist the CodeMirror edit");
  }
  ok("code panel edit persisted with ⌘S (HMR-visible)");
  await win.screenshot({ path: join(shots, "e2e2-3-code.png") });

  console.log("\nPhase 2 (slice 1) e2e: PASS");
} finally {
  await app.close();
  rmSync(demo, { recursive: true, force: true });
}
