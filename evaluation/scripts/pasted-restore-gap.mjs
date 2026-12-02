// Close two gaps: (a) F5 restore of a report produced by a PASTED compose (not the example),
// (b) TTL expiry when only savedAt is set back (expiresAt still in the future).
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
const results = { errors: [] };
const record = (n, d) => { results[n] = d; fs.writeFileSync(`${OUT}/pasted-restore-gap.json`, JSON.stringify(results, null, 2)); };
const MY = "services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n  nginx:\n    image: nginx:1.27\n";
const text = () => page.evaluate(() => document.body.innerText);

await page.goto(URL, { waitUntil: "networkidle" });
await page.fill("#compose", MY);
await page.getByRole("button", { name: /check this stack/i }).click();
await page.waitForFunction(() => /Checked 2 services/.test(document.body.innerText), null, { timeout: 10000 });
const before = await text();
await page.screenshot({ path: `${OUT}/check1-pasted-report-before-f5.png` });
await page.reload({ waitUntil: "networkidle" });
const after = await text();
await page.screenshot({ path: `${OUT}/check1-pasted-report-after-f5.png` });
await page.getByRole("button", { name: /check another stack/i }).click();
await page.waitForTimeout(200);
const boxAfterBack = await page.evaluate(() => document.getElementById("compose")?.value);
record("f5-restore-pasted-compose", {
  labelsIdentical: before === after,
  reportRestored: /Checked 2 services — 1 with reports/.test(after),
  cachedLabelKept: /cached as of 2026-12-02/.test(after),
  boxHoldsPastedCompose: boxAfterBack === MY,
});

// savedAt-only expiry: set savedAt back past the TTL, keep expiresAt in the future
await page.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem("stackcheck.session"));
  raw.savedAt = Date.now() - 31 * 60 * 1000;
  raw.expiresAt = Date.now() + 25 * 60 * 1000; // still in the future
  localStorage.setItem("stackcheck.session", JSON.stringify(raw));
});
await page.reload({ waitUntil: "networkidle" });
const afterSavedAt = await text();
const sessionAfterSavedAt = await page.evaluate(() => localStorage.getItem("stackcheck.session"));
const boxAfterExpiry = await page.evaluate(() => document.getElementById("compose")?.value);
await page.screenshot({ path: `${OUT}/check2-savedat-only-expiry.png` });
record("savedat-only-expiry", {
  landedOnCheckScreen: /See what actually broke when people upgraded each pinned image/.test(afterSavedAt),
  noReport: !/Checked \d+ services/.test(afterSavedAt),
  recordRemoved: sessionAfterSavedAt === null,
  pasteKept: boxAfterExpiry === MY,
});
console.log(JSON.stringify(results, null, 2));
await browser.close();
process.exit(0);
