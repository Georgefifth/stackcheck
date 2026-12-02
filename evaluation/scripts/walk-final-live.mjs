// Final evaluation walk, part 2: live-path checks.
// - sprint-01 check 7 / slice check 7 valid-token clause: GITHUB_API_BASE mock (default mode)
//   on app port 5180 -> every result relabels "live, checked <time>", no cached wording remains.
// - sprint-01 edge 3 + P3 re-test 1 (live-dropped card row note): --alter-comment mock on app
//   port 5182 -> claim dropped + counted, verified cards stay live, dropped row carries its own note.
// - sprint-01 check 8: default base (production 5173) + invalid token -> real GitHub 401
//   plain message, cached labels kept, no live indicator.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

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
const newPage = async (url) => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url, { waitUntil: "networkidle" });
  return { ctx, page };
};
const runExampleCheck = async (page) => {
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForFunction(() => /checked \d+ services/i.test(document.body.innerText), null, { timeout: 15000 });
  return page.evaluate(() => document.body.innerText);
};
const submitToken = async (page, token) => {
  const input = page.locator("input");
  await input.fill(token);
  await page.locator("button").filter({ hasText: /check github now/i }).first().click();
  await page.waitForTimeout(1200);
  return page.evaluate(() => document.body.innerText);
};

// ---------- 1. valid-token live relabel (mock default mode, app on 5180) ----------
{
  const { ctx, page } = await newPage("http://localhost:5180");
  await runExampleCheck(page);
  await page.screenshot({ path: `${OUT}/live-cached-before.png` });
  await check(page, "check7-live-relabel", async () => {
    const before = await page.evaluate(() => document.body.innerText);
    if (!/cached as of 2026-12-02/.test(before)) throw new Error("cached label missing before live check");
    const after = await submitToken(page, "stackcheck-mock-token");
    if (!/live, checked/.test(after)) throw new Error("no live label after valid token");
    if (/cached as of/.test(after)) throw new Error("'cached as of' remains after live relabel");
    if (/Results come from saved data fetched/.test(after)) throw new Error("empty-state cached note remains after live relabel");
    const gateLines = (after.match(/quote checked against the issue body, word for word/g) || []).length;
    if (gateLines < 3) throw new Error("quotes missing after live relabel: " + gateLines);
    if (/Claims dropped by the quote check: ([^0\n]+)/.test(after)) throw new Error("unexpected drops: " + after.match(/Claims dropped[^\n]*/));
    return { gateLines, dropLine: (after.match(/Claims dropped[^\n]*/) || [])[0] };
  });
  await page.screenshot({ path: `${OUT}/check7-live-relabel.png`, fullPage: true });

  // empty-state note relabels too: quiet stack live.
  await check(page, "check7b-empty-state-live", async () => {
    await page.locator("button, a").filter({ hasText: /check another stack/i }).first().click();
    await page.locator("textarea").fill("services:\n  nginx:\n    image: nginx:1.27\n  redis:\n    image: redis:7.2\n");
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForFunction(() => /checked 2 services/i.test(document.body.innerText));
    const cachedText = await page.evaluate(() => document.body.innerText);
    if (!/Results come from saved data fetched 2026-12-02/.test(cachedText)) throw new Error("empty-state cached note missing");
    const after = await submitToken(page, "stackcheck-mock-token");
    if (!/Results are live, checked/.test(after)) throw new Error("empty-state live note missing");
    if (/saved data fetched/.test(after)) throw new Error("empty-state cached note survived live check");
    return { ok: true };
  });
  await page.screenshot({ path: `${OUT}/check7b-empty-state-live.png` });
  await ctx.close();
}

// ---------- 2. alter-comment mock (app on 5182): drop + P3 re-test row note ----------
{
  const { ctx, page } = await newPage("http://localhost:5182");
  await runExampleCheck(page);
  await check(page, "edge3-altered-drop", async () => {
    const after = await submitToken(page, "stackcheck-mock-token");
    if (!/Claims dropped by the quote check: 1/.test(after)) throw new Error("drop counter not 1: " + (after.match(/Claims dropped[^\n]*/) || ["none"])[0]);
    if (/I can confirm this\./.test(after)) throw new Error("altered comment quote still rendered");
    if (!/live, checked/.test(after)) throw new Error("verified cards not labelled live");
    if (!/Checked 5 services — 1 with reports/.test(after)) throw new Error("summary not recomputed: " + after.split("\n").slice(0, 4).join(" / "));
    return { drop: 1 };
  });

  // P3 #1 re-test: the dropped card's row carries its own per-card note.
  await check(page, "p3retest1-dropped-row-note", async () => {
    const note = await page.evaluate(() => {
      const text = document.body.innerText;
      const idx = text.indexOf("Dropped by the live quote check");
      return { present: idx >= 0, context: idx >= 0 ? text.slice(Math.max(0, idx - 120), idx + 120) : null };
    });
    if (!note.present) throw new Error("per-card note 'Dropped by the live quote check…' missing from the dropped row");
    return note;
  });
  await page.screenshot({ path: `${OUT}/p3retest1-dropped-row-note.png`, fullPage: true });
  await ctx.close();
}

// ---------- 3. invalid token -> real GitHub 401 (production 5173, default base) ----------
{
  const { ctx, page } = await newPage("http://localhost:5173");
  await runExampleCheck(page);
  await check(page, "check8-real-github-401", async () => {
    const after = await submitToken(page, "definitely-not-a-real-token-ghp_0000000000");
    if (!/GitHub did not accept that token\. Showing saved results instead\./.test(after)) throw new Error("401 message wrong: " + (after.match(/GitHub[^\n]*/) || ["none"])[0]);
    if (!/cached as of 2026-12-02/.test(after)) throw new Error("cached labels dropped after 401");
    if (/live, checked/.test(after)) throw new Error("live indicator shown after failed token");
    return { ok: true };
  });
  await page.screenshot({ path: `${OUT}/check8-real-github-401.png`, fullPage: true });
  await ctx.close();
}

fs.writeFileSync(`${OUT}/walk-live.json`, JSON.stringify({ results, errors }, null, 2));
console.table(results.map(({ name, ok, ms, detail, error }) => ({ name, ok, ms, detail: detail ? JSON.stringify(detail).slice(0, 110) : "", error: (error || "").slice(0, 140) })));
console.log("console errors:", errors.length ? errors : "none");
await browser.close();
process.exit(results.every((r) => r.ok) && errors.length === 0 ? 0 : 1);
