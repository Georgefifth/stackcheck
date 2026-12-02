// Edge 4 (390px) + check 4 (brand mark) + design captures at 1366x625 and 390x760.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = process.env.URL || "http://localhost:5173";
const OUT = process.env.OUT || "evidence/eval/sprint-01-r1";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const results = {};
const record = (n, d) => { results[n] = d; fs.writeFileSync(`${OUT}/mobile-brand.json`, JSON.stringify(results, null, 2)); };

async function shot(url, w, h, path, extra) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url, { waitUntil: "networkidle" });
  if (extra) await extra(page);
  await page.screenshot({ path });
  return { ctx, page, errors };
}

// ---------------- Edge 4: landing at 390px ----------------
{
  const { ctx, page, errors } = await shot(URL, 390, 760, `${OUT}/edge4-landing-390.png`);
  const m = await page.evaluate(() => {
    const out = {};
    out.scrollWidth = document.documentElement.scrollWidth;
    out.innerWidth = window.innerWidth;
    out.horizontalOverflow = document.documentElement.scrollWidth > window.innerWidth;
    const pill = [...document.querySelectorAll("button")].find((b) => /check this stack/i.test(b.innerText));
    if (pill) {
      const r = pill.getBoundingClientRect();
      const cs = getComputedStyle(pill);
      out.pill = { top: r.top, bottom: r.bottom, width: r.width, height: r.height, fullWidth: r.width >= window.innerWidth - 32, min44: r.height >= 44, fontSize: cs.fontSize };
    }
    const ta = document.getElementById("compose");
    const tacs = getComputedStyle(ta);
    out.textarea = { width: ta.getBoundingClientRect().width, fontSize: tacs.fontSize, height: ta.clientHeight, scrollHeight: ta.scrollHeight };
    const lede = document.querySelector(".lede");
    if (lede) out.ledeFontSize = getComputedStyle(lede).fontSize;
    const h1 = document.querySelector("h1");
    if (h1) out.h1FontSize = getComputedStyle(h1).fontSize;
    out.bodyMinFont = Math.min(...[...document.querySelectorAll("p, span, label, button, a")].filter((el) => el.offsetParent !== null && el.textContent.trim()).map((el) => parseFloat(getComputedStyle(el).fontSize)));
    // body type at least 16px: check the main reading elements
    const composeLabel = document.querySelector('label[for="compose"]');
    out.composeLabelFont = composeLabel ? getComputedStyle(composeLabel).fontSize : null;
    const helper = document.getElementById("compose-help");
    out.helperFont = helper ? getComputedStyle(helper).fontSize : null;
    // all pill-like controls at 390
    out.controls = [...document.querySelectorAll("button")].filter((b) => b.offsetParent !== null).map((b) => {
      const cs = getComputedStyle(b);
      const r = b.getBoundingClientRect();
      return { text: b.innerText.slice(0, 30), w: r.width, h: r.height, font: cs.fontSize };
    });
    return out;
  });
  // reset control height at 390 (paste non-example text first)
  await page.fill("#compose", "services:\n  x:\n    image: nginx:1.27\n");
  await page.waitForTimeout(200);
  m.resetControlAt390 = await page.evaluate(() => {
    const el = [...document.querySelectorAll("button")].find((b) => /reset to example/i.test(b.innerText));
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { w: r.width, h: r.height, font: cs.fontSize };
  });
  await page.screenshot({ path: `${OUT}/edge4-landing-390-reset.png` });
  m.consoleErrors = errors;
  record("edge4-390", m);
  console.log(JSON.stringify(m, null, 2));
  await ctx.close();
}

// ---------------- Check 4: brand mark on both screens, at 24px ----------------
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: "networkidle" });
  const checkScreenMark = await page.evaluate(() => document.querySelector(".brand svg")?.outerHTML || null);
  const markBox = await page.evaluate(() => {
    const el = document.querySelector(".brand-mark");
    const r = el.getBoundingClientRect();
    return { w: r.width, h: r.height, renderedAt24: r.width === 24 && r.height === 24 };
  });
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
  const reportMark = await page.evaluate(() => document.querySelector(".report-top .brand svg")?.outerHTML || null);
  // zoomed crops of the mark for legibility
  await page.evaluate(() => { const el = document.querySelector(".brand"); el.style.transform = "scale(4)"; el.style.transformOrigin = "left center"; });
  await page.screenshot({ path: `${OUT}/check4-brandmark-report-4x.png` });
  await page.evaluate(() => { const el = document.querySelector(".brand"); el.style.transform = "none"; });
  await page.getByRole("button", { name: /check another stack/i }).click();
  await page.waitForTimeout(200);
  await page.evaluate(() => { const el = document.querySelector(".brand"); el.style.transform = "scale(4)"; el.style.transformOrigin = "left center"; });
  await page.screenshot({ path: `${OUT}/check4-brandmark-check-4x.png` });
  record("check4-brandmark", {
    checkScreenMark,
    reportMark,
    sameMarkOnBothScreens: checkScreenMark === reportMark,
    markBox,
    isFlatGeometricSvg: (checkScreenMark || "").includes("<svg") && !/gradient|<image/i.test(checkScreenMark || ""),
  });
  await ctx.close();
}

// ---------------- design captures: report at both sizes ----------------
{
  const { ctx, page } = await shot(URL, 1366, 625, `${OUT}/design-1366-landing.png`);
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
  await page.screenshot({ path: `${OUT}/design-1366-report.png` });
  await ctx.close();
  const r2 = await shot(URL, 390, 760, `${OUT}/design-390-landing.png`, async (p) => {
    await p.getByRole("button", { name: /check this stack/i }).click();
    await p.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
  });
  await r2.page.screenshot({ path: `${OUT}/design-390-report.png` });
  const m = await r2.page.evaluate(() => ({
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  record("design-390-report", m);
  await r2.ctx.close();
}

console.log(JSON.stringify(results, null, 2));
await browser.close();
process.exit(0);
