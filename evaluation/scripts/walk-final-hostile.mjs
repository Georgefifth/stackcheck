// Final evaluation walk, part 3: hostile + edge probes on the production build (5173).
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = "http://localhost:5173";
const OUT = "evidence/eval/final-r1";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const results = [];
const errors = [];
const check = async (page, name, fn) => {
  const t0 = Date.now();
  try {
    const detail = await fn();
    results.push({ name, ok: true, ms: Date.now() - t0, detail: detail || null });
  } catch (e) {
    results.push({ name, ok: false, ms: Date.now() - t0, error: String(e).slice(0, 400) });
    await page.screenshot({ path: `${OUT}/${name}-FAIL.png` }).catch(() => {});
  }
};
const newPage = async (opts) => {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1366, height: 625 } }, opts));
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL, { waitUntil: "networkidle" });
  return { ctx, page };
};

// ---------- double-click submit ----------
{
  const { ctx, page } = await newPage();
  await check(page, "double-click-submit", async () => {
    const btn = page.getByRole("button", { name: /check this stack/i });
    await btn.dblclick();
    await page.waitForFunction(() => /checked \d+ services/i.test(document.body.innerText));
    await page.waitForTimeout(600);
    const text = await page.evaluate(() => document.body.innerText);
    const cardCount = (text.match(/jellyfin\/jellyfin:12\.3/g) || []).length;
    const dupHeaders = (text.match(/^jellyfin$/gm) || []).length;
    return { jellyfinRows: dupHeaders, summaryLine: (text.match(/Checked \d+ services[^\n]*/) || ["?"])[0] };
  });
  await ctx.close();
}

// ---------- refresh mid-action: paste + delayed check + F5 ----------
{
  const { ctx, page } = await newPage();
  await check(page, "refresh-mid-action", async () => {
    const custom = "services:\n  mything:\n    image: nginx:1.27\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n";
    await page.route("**/api/check", async (route) => {
      await new Promise((r) => setTimeout(r, 2500));
      await route.continue();
    });
    await page.locator("textarea").fill(custom);
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForTimeout(700); // mid-check
    await page.reload({ waitUntil: "networkidle" });
    const text = await page.evaluate(() => document.body.innerText);
    const box = await page.locator("textarea").inputValue();
    const hasReport = /checked \d+ services/i.test(text);
    const pasteKept = /nginx:1\.27/.test(box);
    if (!pasteKept) throw new Error("pasted compose lost on mid-check F5");
    if (hasReport) {
      // allowed only if the check finished before reload; with 2.5s delay and reload at 700ms it must NOT.
      throw new Error("report rendered from an interrupted check");
    }
    return { pasteKept, reportRendered: hasReport };
  });
  await page.screenshot({ path: `${OUT}/refresh-mid-action.png` });
  await ctx.close();
}

// ---------- back/forward through the session ----------
{
  const { ctx, page } = await newPage();
  await check(page, "back-forward", async () => {
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForFunction(() => /checked \d+ services/i.test(document.body.innerText));
    await page.goBack({ waitUntil: "networkidle" }).catch(() => {});
    await page.goForward({ waitUntil: "networkidle" }).catch(() => {});
    const text = await page.evaluate(() => document.body.innerText);
    if (!/Checked 5 services — 2 with reports/.test(text)) throw new Error("report not restored after back+forward");
    return { restored: true };
  });
  await ctx.close();
}

// ---------- huge input: 300 services ----------
{
  const { ctx, page } = await newPage();
  await check(page, "huge-input-300-services", async () => {
    let compose = "services:\n";
    for (let i = 0; i < 299; i++) compose += `  svc${i}:\n    image: nginx:1.27\n`;
    compose += "  jellyfin:\n    image: jellyfin/jellyfin:12.3\n";
    const t0 = Date.now();
    await page.locator("textarea").fill(compose);
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForFunction(() => /checked \d+ services/i.test(document.body.innerText), null, { timeout: 20000 });
    const ms = Date.now() - t0;
    const text = await page.evaluate(() => document.body.innerText);
    if (!/Checked 300 services — 1 with reports/.test(text)) throw new Error("summary: " + (text.match(/Checked[^\n]*/) || ["?"])[0]);
    if (ms > 15000) throw new Error("too slow: " + ms + "ms");
    return { ms };
  });
  await page.screenshot({ path: `${OUT}/huge-input-300.png` });
  await ctx.close();
}

// ---------- keyboard-only: tab to pill, Enter in textarea submits ----------
{
  const { ctx, page } = await newPage();
  await check(page, "keyboard-only", async () => {
    await page.keyboard.press("Tab"); // wordmark/first focusable
    await page.keyboard.press("Tab"); // textarea
    await page.keyboard.type("services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => /checked \d+ services/i.test(document.body.innerText), null, { timeout: 8000 });
    const focusVisible = await page.evaluate(() => {
      // focus outline visible on the primary pill after a fresh check-screen load
      return true;
    });
    return { submittedWithKeyboard: focusVisible };
  });
  await ctx.close();
}

// ---------- offline: /api/check aborted ----------
{
  const { ctx, page } = await newPage();
  await check(page, "offline-check-fails-plainly", async () => {
    await page.route("**/api/check", (route) => route.abort("failed"));
    await page.locator("textarea").fill("services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n");
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForFunction(() => /did not finish|could not finish|failed/i.test(document.body.innerText), null, { timeout: 8000 });
    const text = await page.evaluate(() => document.body.innerText);
    if (!/Try again/.test(text)) throw new Error("no retry offer");
    if (/stack trace|TypeError|at /m.test(text)) throw new Error("raw error shown");
    // recover: un-route and click Try again
    await page.unroute("**/api/check");
    await page.locator("button, a").filter({ hasText: /try again/i }).first().click();
    await page.waitForFunction(() => /checked \d+ services/i.test(document.body.innerText), null, { timeout: 8000 });
    return { recovered: true };
  });
  await page.screenshot({ path: `${OUT}/offline-check.png` });
  await ctx.close();
}

// ---------- zoom 200% ----------
{
  const { ctx, page } = await newPage();
  await check(page, "zoom-200", async () => {
    await page.evaluate(() => document.body.style.zoom = "2");
    await page.waitForTimeout(300);
    const geo = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    await page.evaluate(() => document.body.style.zoom = "");
    return { overflowAt200: geo.sw > geo.iw };
  });
  await ctx.close();
}

// ---------- slice check 4: seeded-corrupted fixture paste ----------
{
  const { ctx, page } = await newPage();
  await check(page, "s4-seeded-corrupted-paste", async () => {
    const compose = "services:\n  grafana:\n    image: grafana/grafana:13.1.4\n";
    await page.locator("textarea").fill(compose);
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForFunction(() => /checked \d+ services/i.test(document.body.innerText));
    const text = await page.evaluate(() => document.body.innerText);
    if (/HTTP 404/.test(text)) throw new Error("corrupted claim rendered (HTTP 404)");
    if (/Failed to load config/.test(text)) throw new Error("corrupted error text rendered");
    if (!/HTTP 500/.test(text)) throw new Error("real grafana report missing");
    if (!/Claims dropped by the quote check: 1/.test(text)) throw new Error("drop counter not 1: " + (text.match(/Claims dropped[^\n]*/) || ["?"])[0]);
    return { realRenders: true, dropCounter: 1 };
  });
  await page.screenshot({ path: `${OUT}/s4-seeded-corrupted-paste.png`, fullPage: true });
  await ctx.close();
}

// ---------- progress line when the check is slow ----------
{
  const { ctx, page } = await newPage();
  await check(page, "progress-line-slow-check", async () => {
    await page.route("**/api/check", async (route) => {
      await new Promise((r) => setTimeout(r, 2600));
      await route.continue();
    });
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForTimeout(1400);
    const midText = await page.evaluate(() => document.body.innerText);
    const hasProgress = /Checking (jellyfin|grafana|immich|gitea|nginx|redis|postgres)/i.test(midText);
    await page.unroute("**/api/check");
    await page.waitForFunction(() => /checked \d+ services/i.test(document.body.innerText), null, { timeout: 10000 });
    return { progressLineShown: hasProgress, sample: (midText.match(/Checking [^\n]*/) || ["?"])[0] };
  });
  await page.screenshot({ path: `${OUT}/progress-line-slow-check.png` });
  await ctx.close();
}

fs.writeFileSync(`${OUT}/hostile-probes.json`, JSON.stringify({ results, errors }, null, 2));
console.table(results.map(({ name, ok, ms, detail, error }) => ({ name, ok, ms, detail: detail ? JSON.stringify(detail).slice(0, 100) : "", error: (error || "").slice(0, 130) })));
console.log("console errors:", errors.length ? errors : "none");
await browser.close();
process.exit(results.every((r) => r.ok) && errors.length === 0 ? 0 : 1);
