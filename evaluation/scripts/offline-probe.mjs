// Offline probe: /api/check aborted -> error state, then server back -> retry works.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";
const URL = "http://localhost:5173";
const OUT = "evidence/eval/sprint-01-r1";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(URL, { waitUntil: "networkidle" });
await page.fill("#compose", "services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n");
await page.route("**/api/check", (route) => route.abort("connectionrefused"));
await page.getByRole("button", { name: /check this stack/i }).click();
await page.waitForFunction(() => /offline|could not finish/i.test(document.body.innerText), null, { timeout: 15000 });
const errText = await page.evaluate(() => document.body.innerText);
await page.screenshot({ path: `${OUT}/hostile-offline.png` });
await page.unroute("**/api/check");
const retryVisible = await page.getByRole("button", { name: /try again/i }).isVisible().catch(() => false);
if (retryVisible) {
  await page.getByRole("button", { name: /try again/i }).click();
  await page.waitForFunction(() => /Checked \d+ service/.test(document.body.innerText), null, { timeout: 15000 });
}
const after = await page.evaluate(() => document.body.innerText);
const composeKept = (await page.evaluate(() => document.getElementById("compose")?.value || "")).includes("jellyfin:12.3");
const out = {
  errorText: (errText.match(/[^\n]*(offline|could not finish)[^\n]*/) || [])[0] || null,
  rawStackTraceShown: /Error|at\s+\w+\s+\(/.test(errText),
  retryWorked: /Checked 1 service — 1 with reports/.test(after),
  composeKept,
  consoleErrors: errors,
};
fs.writeFileSync(`${OUT}/offline-probe.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await browser.close();
