// Focus style from real keyboard Tab, and back-forward navigation.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";
const URL = process.env.URL || "http://localhost:5173";
const OUT = process.env.OUT || "evidence/eval/sprint-01-r1";
const browser = await chromium.launch();
const results = {};
const record = (n, d) => { results[n] = d; fs.writeFileSync(`${OUT}/focus-backforward.json`, JSON.stringify(results, null, 2)); };

const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(URL, { waitUntil: "networkidle" });
await page.evaluate(() => document.body.focus());
await page.keyboard.press("Tab"); // textarea expected
await page.keyboard.press("Tab"); // pill expected
const focusInfo = await page.evaluate(() => {
  const el = document.activeElement;
  const cs = getComputedStyle(el);
  return { tag: el.tagName, text: (el.innerText || "").slice(0, 25), outline: cs.outlineStyle === "none" ? null : `${cs.outlineWidth} ${cs.outlineColor}`, boxShadow: cs.boxShadow === "none" ? null : cs.boxShadow, borderColor: cs.borderColor };
});
record("tab-focus-on-pill", focusInfo);
await page.screenshot({ path: `${OUT}/focus-pill.png` });

// run the check by keyboard, then back-forward
await page.keyboard.press("Enter");
await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 15000 });
await page.goBack();
await page.waitForTimeout(400);
await page.goForward();
await page.waitForTimeout(1000);
const t = await page.evaluate(() => document.body.innerText);
record("back-then-forward", {
  url: page.url(),
  reportRestoredAfterForward: /Checked 5 services — 2 with reports/.test(t),
  composeInBoxAfterForward: /postgres:16\.4/.test(await page.evaluate(() => document.getElementById("compose")?.value || "")),
  consoleErrors: errors,
});
console.log(JSON.stringify(results, null, 2));
await browser.close();
process.exit(0);
