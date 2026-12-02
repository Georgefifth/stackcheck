// Stranger test for STACKCHECK slice — evaluator run, round 1.
// Protocol: only the URL and the one-sentence pitch are known.
// Task: "Check the example stack and tell me what to skip tonight."
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL_ = JSON.parse(fs.readFileSync("project/config.json", "utf8")).live_url;
const OUT = "evidence/eval/slice-r1";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const results = [];
const errors = [];

async function strangerPass(label, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push(String(e)));

  const t0 = Date.now();
  await page.goto(URL_, { waitUntil: "networkidle" });
  const loadMs = Date.now() - t0;

  // What a stranger sees in the first screen (above the fold), verbatim.
  const firstScreen = await page.evaluate(() => {
    const fold = window.innerHeight;
    const els = Array.from(document.querySelectorAll("body *"));
    const seen = [];
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.top < fold && r.height > 0 && el.children.length === 0) {
        const t = (el.innerText || "").trim();
        if (t) seen.push(t);
      }
    }
    return { text: seen, viewport: `${window.innerWidth}x${window.innerHeight}`, scrollH: document.body.scrollHeight };
  });

  await page.screenshot({ path: `${OUT}/stranger-${label}-00-landing.png` });

  // Find the primary action as a stranger would: the most prominent button.
  const buttons = await page.evaluate(() =>
    Array.from(document.querySelectorAll("button, [role=button]")).map((b) => ({
      text: (b.innerText || "").trim(),
      rect: b.getBoundingClientRect().toJSON(),
    }))
  );

  // The obvious action: click the button that says "Check this stack" (or the only big one).
  const tClick = Date.now();
  let clicked = null;
  for (const b of buttons) {
    if (/check this stack/i.test(b.text)) { clicked = b.text; break; }
  }
  if (!clicked && buttons.length === 1) clicked = buttons[0].text;
  let hesitation = null;
  if (!clicked) {
    hesitation = "no obvious primary action found; buttons: " + JSON.stringify(buttons.map((b) => b.text));
    results.push({ pass: label, step: "find-action", ok: false, note: hesitation });
  } else {
    await page.getByRole("button", { name: clicked }).click();
  }

  // Wait for the report: summary line / cards.
  const tReport0 = Date.now();
  let reportMs = null;
  try {
    await page.waitForFunction(
      () => /Checked \d+ services?/.test(document.body.innerText),
      { timeout: 20000 }
    );
    reportMs = Date.now() - tClick;
  } catch {
    reportMs = null;
  }
  await page.screenshot({ path: `${OUT}/stranger-${label}-01-after-click.png`, fullPage: false });

  const reportText = reportMs
    ? await page.evaluate(() => document.body.innerText)
    : "(report did not appear within 20s)";

  // What is visible without any scrolling (the first screen of the report)?
  const firstReportScreen = reportMs
    ? await page.evaluate(() => {
        const fold = window.innerHeight;
        const els = Array.from(document.querySelectorAll("body *"));
        const seen = [];
        for (const el of els) {
          const r = el.getBoundingClientRect();
          if (r.top < fold && r.height > 0 && el.children.length === 0) {
            const t = (el.innerText || "").trim();
            if (t) seen.push(t);
          }
        }
        return seen;
      })
    : [];

  await page.screenshot({ path: `${OUT}/stranger-${label}-02-report-fold.png` });

  // Can a stranger answer "what do I skip tonight" without scrolling further?
  results.push({
    pass: label,
    step: "landing",
    ok: true,
    loadMs,
    firstScreenText: firstScreen.text,
    buttons: buttons.map((b) => ({ text: b.text, w: Math.round(b.rect.width), h: Math.round(b.rect.height) })),
  });
  results.push({
    pass: label,
    step: "report",
    ok: !!reportMs,
    reportMs,
    foldText: firstReportScreen.slice(0, 40),
    consoleErrors: errs,
  });

  await ctx.close();
  return { reportText, page };
}

const desktop = await strangerPass("desktop", 1440, 900);
// Save full report text for the contract walk
fs.writeFileSync(`${OUT}/stranger-desktop-report.txt`, desktop.reportText);

const mobile = await strangerPass("mobile", 390, 760);
fs.writeFileSync(`${OUT}/stranger-mobile-report.txt`, mobile.reportText);

fs.writeFileSync(`${OUT}/stranger-test.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results.map((r) => ({ pass: r.pass, step: r.step, ok: r.ok, reportMs: r.reportMs })), null, 2));
await browser.close();
