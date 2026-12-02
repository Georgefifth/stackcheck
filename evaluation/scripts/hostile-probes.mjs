// Hostile probes beyond the contract edges: empty input, garbage input, huge input,
// double-click, back button, keyboard-only, and exact time-to-report.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = process.env.URL || "http://localhost:5173";
const OUT = process.env.OUT || "evidence/eval/sprint-01-r1";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const results = {};
const record = (n, d) => { results[n] = d; fs.writeFileSync(`${OUT}/hostile-probes.json`, JSON.stringify(results, null, 2)); };

async function fresh() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL, { waitUntil: "networkidle" });
  return { ctx, page, errors };
}
const text = (page) => page.evaluate(() => document.body.innerText);

// empty input
{
  const { ctx, page, errors } = await fresh();
  await page.fill("#compose", "");
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForTimeout(600);
  const t = await text(page);
  record("empty-input", {
    message: (t.match(/Paste a docker compose file[^\n]*/) || [])[0] || null,
    stillOnCheckScreen: /See what actually broke when people upgraded each pinned image/.test(t),
    typedTextKept: (await page.evaluate(() => document.getElementById("compose")?.value)) === "",
    consoleErrors: errors,
  });
  await page.screenshot({ path: `${OUT}/hostile-empty-input.png` });
  await ctx.close();
}

// garbage input (wrong type)
{
  const { ctx, page, errors } = await fresh();
  await page.fill("#compose", "this is not a compose file at all\njust words and no image lines");
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForTimeout(800);
  const t = await text(page);
  record("garbage-input", {
    message: (t.match(/Paste a docker compose file[^\n]*/) || [])[0] || null,
    typedTextKept: (await page.evaluate(() => document.getElementById("compose")?.value)).startsWith("this is not"),
    consoleErrors: errors,
  });
  await page.screenshot({ path: `${OUT}/hostile-garbage-input.png` });
  await ctx.close();
}

// huge input (250 services)
{
  const { ctx, page, errors } = await fresh();
  const huge = "services:\n" + Array.from({ length: 250 }, (_, i) => `  s${i}:\n    image: nginx:1.2${i}`).join("\n") + "\n";
  await page.fill("#compose", huge);
  const t0 = Date.now();
  await page.getByRole("button", { name: /check this stack/i }).click();
  let outcome = "timeout";
  try {
    await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText) || /paste a docker compose/i.test(document.body.innerText), null, { timeout: 30000 });
    outcome = /Checked \d+ services/.test(await text(page)) ? "report" : "message";
  } catch { outcome = "timeout"; }
  record("huge-input", { outcome, ms: Date.now() - t0, consoleErrors: errors });
  await page.screenshot({ path: `${OUT}/hostile-huge-input.png` });
  await ctx.close();
}

// double click on submit
{
  const { ctx, page, errors } = await fresh();
  const btn = page.getByRole("button", { name: /check this stack/i });
  const t0 = Date.now();
  await btn.click({ clickCount: 2 });
  await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 15000 });
  const ms = Date.now() - t0;
  const t = await text(page);
  const jellyfinMentions = (t.match(/jellyfin\/jellyfin:12\.3/g) || []).length;
  record("double-click", {
    reportRendered: /Checked 5 services — 2 with reports/.test(t),
    msToReport: ms,
    noDuplicatedCards: (await page.evaluate(() => document.querySelectorAll(".card-list > *").length)) === 5,
    consoleErrors: errors,
  });
  await ctx.close();
}

// back button after report
{
  const { ctx, page, errors } = await fresh();
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 15000 });
  await page.goBack();
  await page.waitForTimeout(600);
  const t = await text(page);
  record("back-button", {
    afterBack: /Checked \d+ services/.test(t) ? "report-restored" : /See what actually broke/.test(t) ? "check-screen" : "other",
    noErrorState: !/server may be offline|check could not finish/i.test(t),
    consoleErrors: errors,
  });
  await page.screenshot({ path: `${OUT}/hostile-back-button.png` });
  await ctx.close();
}

// keyboard-only: tab to the pill and press Enter, then Enter submits from the textarea
{
  const { ctx, page, errors } = await fresh();
  await page.fill("#compose", "services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n");
  await page.evaluate(() => { const el = document.getElementById("compose"); el.blur(); el.focus(); });
  const t0 = Date.now();
  await page.keyboard.press("Enter"); // Enter in the textarea submits
  let ok = true;
  try {
    await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 15000 });
  } catch { ok = false; }
  const t = await text(page);
  const focusVisible = await page.evaluate(() => {
    const el = document.querySelector(".report-top button, textarea");
    return el ? getComputedStyle(el).outlineStyle : "none";
  });
  record("keyboard-only", {
    enterSubmits: ok,
    focusOutlineStyle: focusVisible,
    consoleErrors: errors,
  });
  await ctx.close();
}

// timing: click -> report
{
  const { ctx, page } = await fresh();
  const t0 = Date.now();
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 15000 });
  record("time-to-report-ms", { ms: Date.now() - t0 });
  await ctx.close();
}

console.log(JSON.stringify(results, null, 2));
await browser.close();
process.exit(0);
