// Diagnostic probe: log console errors + non-200 network responses for the given URL.
// Usage: node scripts/browser/probe-console.mjs <url> [steps]
import { chromium } from "playwright";

const url = process.argv[2];
const steps = Number(process.argv[3] || 3);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 625 } });
const bad = [];
const cons = [];
page.on("console", (m) => { if (m.type() === "error") cons.push(m.text()); });
page.on("response", (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
page.on("requestfailed", (r) => bad.push(`FAILED ${r.url()} :: ${r.failure()?.errorText}`));
await page.goto(url, { waitUntil: "networkidle" });
for (let i = 0; i < steps; i++) {
  const btn = page.getByRole("button", { name: /check this stack/i });
  if (await btn.isVisible().catch(() => false)) await btn.click().catch(() => {});
  await page.waitForTimeout(1500);
}
console.log("=== non-200 / failed requests:");
for (const b of [...new Set(bad)]) console.log(" ", b);
console.log("=== console errors:");
for (const c of [...new Set(cons)]) console.log(" ", c);
if (!bad.length && !cons.length) console.log(" (none)");
await browser.close();
