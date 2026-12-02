// Instant demo path regression: click "Check this stack" on the preloaded example, no paste.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = "http://localhost:5173";
const OUT = "evidence/eval/competitor-ux-retest";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto(URL, { waitUntil: "networkidle" });
const t0 = Date.now();
await page.getByRole("button", { name: /check this stack/i }).click();
await page.getByText(/Checked 5 services/).first().waitFor({ timeout: 10000 });
const ms = Date.now() - t0;
await page.waitForTimeout(200);
const summary = (await page.getByText(/Checked 5 services/).first().textContent()).trim();
const order = await page.evaluate(() =>
  [...document.querySelectorAll("h2")].map((h) => h.textContent.trim())
);
const fold = await page.evaluate(() => {
  const el = [...document.querySelectorAll("h2")].find((h) => h.textContent.trim() === "jellyfin");
  return el ? Math.round(el.getBoundingClientRect().y) : null;
});
await page.screenshot({ path: `${OUT}/demo-path-fold.png` });
const out = { summary, cardOrder: order, jellyfinHeadingY: fold, renderMs: ms, consoleErrors: errors };
fs.writeFileSync(`${OUT}/demo-path.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await browser.close();
process.exit(errors.length ? 1 : 0);
