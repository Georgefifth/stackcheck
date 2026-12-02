// Focused follow-ups: bad-input message, 1-service summary, Enter submit, focus styles, back-button state.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = process.env.URL || "http://localhost:5173";
const OUT = process.env.OUT || "evidence/eval/sprint-01-r1";

const browser = await chromium.launch();
const results = {};
const record = (n, d) => { results[n] = d; fs.writeFileSync(`${OUT}/hostile-followup.json`, JSON.stringify(results, null, 2)); };

async function fresh() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL, { waitUntil: "networkidle" });
  return { ctx, page, errors };
}
const text = (p) => p.evaluate(() => document.body.innerText);

// bad-input message exact text + aria-invalid
for (const [name, value] of [["empty", ""], ["garbage", "not a compose file, just words"]]) {
  const { ctx, page, errors } = await fresh();
  await page.fill("#compose", value);
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForTimeout(700);
  const errText = await page.evaluate(() => document.getElementById("compose-error")?.textContent?.trim() || null);
  const ariaInvalid = await page.evaluate(() => document.getElementById("compose")?.getAttribute("aria-invalid"));
  const helpVisible = await page.evaluate(() => !!document.getElementById("compose-help"));
  record(`bad-input-${name}`, { errText, ariaInvalid, helpVisible, consoleErrors: errors });
  await page.screenshot({ path: `${OUT}/hostile-followup-bad-input-${name}.png` });
  await ctx.close();
}

// 1-service summary wording (singular?) and Enter submit from the textarea
{
  const { ctx, page, errors } = await fresh();
  await page.fill("#compose", "services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n");
  await page.evaluate(() => { const el = document.getElementById("compose"); el.blur(); el.focus(); });
  await page.keyboard.press("Enter");
  let summary = null;
  try {
    await page.waitForFunction(() => /Checked \d+ service/.test(document.body.innerText), null, { timeout: 15000 });
    summary = (await text(page)).split("\n").find((l) => /Checked \d+/.test(l));
  } catch { summary = "TIMEOUT: no report"; }
  record("enter-submit-and-single-service", { summary, consoleErrors: errors });
  await page.screenshot({ path: `${OUT}/hostile-followup-enter-submit.png` });
  await ctx.close();
}

// focus visibility: tab to the pill, inspect its focus style
{
  const { ctx, page } = await fresh();
  await page.evaluate(() => { const el = document.getElementById("compose"); el.blur(); document.body.focus(); });
  for (let i = 0; i < 6; i++) await page.keyboard.press("Tab");
  const focusInfo = await page.evaluate(() => {
    const el = document.activeElement;
    const cs = getComputedStyle(el);
    return {
      tag: el.tagName, id: el.id, text: (el.innerText || el.value || "").slice(0, 30),
      outline: cs.outlineStyle === "none" ? null : `${cs.outlineWidth} ${cs.outlineColor}`,
      boxShadow: cs.boxShadow === "none" ? null : cs.boxShadow,
      borderColor: cs.borderColor,
    };
  });
  await page.screenshot({ path: `${OUT}/hostile-followup-focus.png` });
  record("focus-visible", focusInfo);
  await ctx.close();
}

// back button: what is actually on screen after goBack
{
  const { ctx, page } = await fresh();
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 15000 });
  await page.goBack();
  await page.waitForTimeout(800);
  const url = page.url();
  const t = await text(page);
  record("back-button-state", { url, bodyTextLen: t.length, bodyTextStart: t.slice(0, 120) });
  await ctx.close();
}

console.log(JSON.stringify(results, null, 2));
await browser.close();
process.exit(0);
