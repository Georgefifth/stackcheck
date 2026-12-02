// Retry oversized-input probe: set textarea value via native setter (React-controlled).
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL_ = JSON.parse(fs.readFileSync("project/config.json", "utf8")).live_url;
const OUT = "evidence/eval/slice-r1";
const results = [];
const record = (n, ok, d = "") => { results.push({ n, ok, d: String(d).slice(0, 300) }); if (!ok) console.log(`FAIL ${n}: ${d}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(String(e)));

const huge = "services:\n" + Array.from({ length: 4000 }, (_, i) => `  s${i}:\n    image: nginx:1.27`).join("\n");
console.log("input size:", (huge.length / 1024).toFixed(0), "KB");

await page.goto(URL_, { waitUntil: "networkidle" });
await page.evaluate((text) => {
  const ta = document.querySelector("#compose");
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
  setter.call(ta, text);
  ta.dispatchEvent(new Event("input", { bubbles: true }));
}, huge);
await page.getByRole("button", { name: "Check this stack" }).click();
await page.waitForFunction(() => /Checked \d+ services?|The check did not finish/.test(document.body.innerText), { timeout: 20000 });
const state = await page.evaluate(() => ({
  error: /The check did not finish/.test(document.body.innerText),
  lede: document.querySelector(".lede")?.innerText,
  retry: [...document.querySelectorAll("button")].some((b) => /Try again/.test(b.innerText)),
  summary: document.querySelector(".report-header h1")?.innerText,
}));
await page.screenshot({ path: `${OUT}/probe-oversized.png` });
record("probe-oversized-plain-handling", (state.error && state.retry && state.lede) || /Checked/.test(state.summary || ""), JSON.stringify(state));
record("probe-oversized-no-pageerror", errs.length === 0, errs.join(";").slice(0, 150));

// A large-but-under-limit compose: 400 services is realistic-scale hostile, must complete
const big = "services:\n" + Array.from({ length: 400 }, (_, i) => `  s${i}:\n    image: nginx:1.27`).join("\n");
await page.goto(URL_, { waitUntil: "networkidle" });
await page.evaluate((text) => {
  const ta = document.querySelector("#compose");
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
  setter.call(ta, text);
  ta.dispatchEvent(new Event("input", { bubbles: true }));
}, big);
const t0 = Date.now();
await page.getByRole("button", { name: "Check this stack" }).click();
await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText), { timeout: 20000 });
const s = await page.evaluate(() => document.querySelector(".report-header h1")?.innerText);
record("probe-400-services-completes", s === "Checked 400 services — 0 with reports", `${s} in ${Date.now() - t0}ms`);

fs.writeFileSync(`${OUT}/hostile-probes-2.json`, JSON.stringify(results, null, 2));
console.log(`\n${results.length} probes, ${results.filter((r) => !r.ok).length} failed`);
await browser.close();
