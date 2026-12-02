// Edge 2: localStorage unavailable — a check still completes in-session,
// no uncaught errors, and "Reset to Example" still restores the Example.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = process.env.URL || "http://localhost:5173";
const OUT = process.env.OUT || "evidence/eval/sprint-01-r1";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

// Make every storage access throw, like blocked site data does.
await page.addInitScript(() => {
  const thrower = () => { throw new Error("Storage is blocked in this context"); };
  Object.defineProperty(window, "localStorage", { get: thrower, set: () => {} });
  Object.defineProperty(window, "sessionStorage", { get: thrower, set: () => {} });
});

await page.goto(URL, { waitUntil: "networkidle" });
const landingText = await page.evaluate(() => document.body.innerText);
const boxHadExample = /image: jellyfin\/jellyfin:12\.3/.test(landingText);

// a check completes in-session
await page.fill("#compose", "services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n  nginx:\n    image: nginx:1.27\n");
await page.getByRole("button", { name: /check this stack/i }).click();
let checked = false;
try {
  await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
  checked = true;
} catch {}
await page.screenshot({ path: `${OUT}/edge2-storage-blocked-report.png`, fullPage: false });

// back to the check screen, make sure the box no longer holds the Example, then Reset
await page.getByRole("button", { name: /check another stack/i }).click();
await page.waitForTimeout(300);
const boxAfterBack = await page.evaluate(() => document.getElementById("compose")?.value);
await page.screenshot({ path: `${OUT}/edge2-storage-blocked-checkscreen.png`, fullPage: false });
let resetWorked = null;
let resetVisible = false;
try {
  const btn = page.getByRole("button", { name: /reset to example/i });
  resetVisible = await btn.isVisible({ timeout: 2000 });
  if (resetVisible) {
    await btn.click();
    await page.waitForTimeout(300);
    const v = await page.evaluate(() => document.getElementById("compose")?.value);
    resetWorked = /image: jellyfin\/jellyfin:12\.3/.test(v) && /postgres:16\.4/.test(v);
    await page.screenshot({ path: `${OUT}/edge2-storage-blocked-after-reset.png`, fullPage: false });
  }
} catch (e) { resetWorked = `err ${e}`.slice(0, 120); }

const out = {
  landingRendered: /See what actually broke when people upgraded each pinned image/.test(landingText),
  boxHadExample,
  checkCompletedWithStorageBlocked: checked,
  noConsoleErrors: errors.length === 0,
  consoleErrors: errors,
  boxAfterBack,
  resetControlVisible: resetVisible,
  resetToExampleWorked: resetWorked,
};
fs.writeFileSync(`${OUT}/edge2-storage-blocked.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await browser.close();
process.exit(out.landingRendered && out.checkCompletedWithStorageBlocked && out.noConsoleErrors && out.resetToExampleWorked === true ? 0 : 1);
