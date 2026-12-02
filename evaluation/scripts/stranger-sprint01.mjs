// Stranger test for sprint-01: only the pitch is known.
// Pitch: "STACKCHECK shows what users actually reported after upgrading each pinned image:
//         verbatim quotes, dispute flags and re-pin steps before you touch your stack."
// Task (ux-contract): "Check the example stack and tell me what to skip tonight."
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = process.env.URL || "http://localhost:5173";
const OUT = process.env.OUT || "evidence/eval/sprint-01-r1/stranger";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const W = Number(process.env.W || 1366);
const H = Number(process.env.H || 625);
const ctx = await browser.newContext({ viewport: { width: W, height: H } });
const page = await ctx.newPage();
const errors = [];
const log = [];
const t0 = Date.now();
const mark = (s) => log.push({ t: ((Date.now() - t0) / 1000).toFixed(1), step: s });
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto(URL, { waitUntil: "networkidle" });
mark("landed, networkidle");
await page.screenshot({ path: `${OUT}/00-landing-5s.png` });
const landingText = await page.evaluate(() => document.body.innerText);
fs.writeFileSync(`${OUT}/00-landing-text.txt`, landingText);
mark("read landing text");

// The core task: check the example stack.
const btn = page.getByRole("button", { name: /check this stack/i });
const btnVisible = await btn.isVisible().catch(() => false);
mark(`primary button visible: ${btnVisible}`);
if (btnVisible) {
  const box = await btn.boundingBox();
  mark(`primary button bbox: ${JSON.stringify(box)}`);
  await btn.click();
  mark("clicked 'Check this stack'");
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${OUT}/01-after-click-3s.png`, fullPage: false });
  const afterText = await page.evaluate(() => document.body.innerText);
  fs.writeFileSync(`${OUT}/01-after-click-text.txt`, afterText);
  mark("captured report text after 3s");
  // What would a stranger read first? capture fold-only text
  const foldText = await page.evaluate(() => {
    const fold = 625;
    const out = [];
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.top < fold && r.bottom > 0 && el.children.length === 0) {
        out.push(el.textContent.trim().slice(0, 200));
      }
    }
    return out;
  });
  fs.writeFileSync(`${OUT}/01-fold-text.json`, JSON.stringify(foldText, null, 2));
  mark("captured fold text");
}

// Tell me what to skip tonight: read the report's summary and first cards
await page.screenshot({ path: `${OUT}/02-report-top.png` });
const summary = await page.evaluate(() => document.body.innerText.split("\n").slice(0, 40).join("\n"));
fs.writeFileSync(`${OUT}/02-report-top-text.txt`, summary);
mark("read report summary");

// Any hesitation-relevant labels on screen: token form, reset, etc.
const controls = await page.evaluate(() =>
  [...document.querySelectorAll("button, a, input, textarea, [role=button]")]
    .map((el) => ({ tag: el.tagName, text: (el.innerText || el.value || el.getAttribute("aria-label") || el.getAttribute("placeholder") || "").slice(0, 80), visible: el.offsetParent !== null }))
    .filter((c) => c.visible)
);
fs.writeFileSync(`${OUT}/03-controls.json`, JSON.stringify(controls, null, 2));
mark(`visible controls: ${controls.map((c) => c.text || c.tag).join(" | ")}`);

// localStorage snapshot: what did it save?
const storage = await page.evaluate(() => {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    const v = localStorage.getItem(k);
    out[k] = v && v.length > 400 ? v.slice(0, 400) + `…(${v.length} chars)` : v;
  }
  return out;
});
fs.writeFileSync(`${OUT}/04-localstorage.json`, JSON.stringify(storage, null, 2));
mark(`localStorage keys: ${Object.keys(storage).join(", ")}`);

fs.writeFileSync(`${OUT}/timeline.json`, JSON.stringify({ log, errors }, null, 2));
console.log(JSON.stringify({ log, errors }, null, 2));
await browser.close();
process.exit(0);
