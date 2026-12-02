// Final-round sprint-01 residuals: TTL expiry (check 2), storage-blocked (edge 2),
// fold geometry + example fits (check 5), long-paste scroll cue (check 6).
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = "http://localhost:5173";
const OUT = "evidence/eval/final-r1";
const browser = await chromium.launch();
const results = [];
const check = async (name, fn) => {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail });
  } catch (e) {
    results.push({ name, ok: false, error: String(e).slice(0, 300) });
  }
};

// ---------- check 5: fold geometry at 1366x625 ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: "networkidle" });
  await check("check5-fold-and-example-fits", async () => {
    const geo = await page.evaluate(() => {
      const pill = [...document.querySelectorAll("button")].find((b) => /check this stack/i.test(b.textContent));
      const ta = document.querySelector("textarea");
      const pillBox = pill.getBoundingClientRect();
      const taBox = ta.getBoundingClientRect();
      const filled = [...document.querySelectorAll("button")].filter((b) => {
        const s = getComputedStyle(b);
        const c = s.backgroundColor.match(/\d+/g);
        return c && (+c[0] + +c[1] + +c[2] < 600) && s.backgroundImage === "none";
      });
      const lastRowVisible = ta.scrollHeight <= ta.clientHeight;
      return {
        pillBottom: +pillBox.bottom.toFixed(2),
        pillInFold: pillBox.bottom <= 625,
        taScrollFits: lastRowVisible,
        taRows: +(ta.clientHeight / 21).toFixed(1),
        postgresVisible: ta.value.includes("postgres:16.4"),
        filledPills: filled.map((b) => b.textContent.trim()),
      };
    });
    if (!geo.pillInFold) throw new Error("pill below fold: " + geo.pillBottom);
    if (!geo.taScrollFits) throw new Error("textarea needs scroll for the Example");
    if (geo.filledPills.length !== 1 || !/check this stack/i.test(geo.filledPills[0])) throw new Error("ink pill not unique: " + JSON.stringify(geo.filledPills));
    return geo;
  });
  await page.screenshot({ path: `${OUT}/check5-landing-1366.png` });

  // ---------- check 6: long paste scroll cue ----------
  await check("check6-long-paste-cue", async () => {
    let long = "services:\n";
    for (let i = 0; i < 40; i++) long += `  svc${i}:\n    image: nginx:1.2.${i}\n`;
    await page.locator("textarea").fill(long);
    const geo = await page.evaluate(() => {
      const ta = document.querySelector("textarea");
      const text = document.body.innerText;
      return { scrollNeeded: ta.scrollHeight > ta.clientHeight, cue: /more lines below|scroll/i.test(text) };
    });
    if (!geo.scrollNeeded) throw new Error("40-line paste should need scroll");
    if (!geo.cue) throw new Error("no visible scroll cue for long paste");
    return geo;
  });
  await page.screenshot({ path: `${OUT}/check6-long-paste-cue.png` });
  await ctx.close();
}

// ---------- check 2: TTL expiry ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: "networkidle" });
  await check("check2-ttl-expiry", async () => {
    const custom = "services:\n  mything:\n    image: nginx:1.27\n";
    await page.locator("textarea").fill(custom);
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForFunction(() => /checked \d+ service/i.test(document.body.innerText));
    await page.evaluate(() => {
      const rec = JSON.parse(localStorage.getItem("stackcheck.session"));
      rec.savedAt = Date.now() - 31 * 60 * 1000;
      rec.expiresAt = Date.now() - 60 * 1000;
      localStorage.setItem("stackcheck.session", JSON.stringify(rec));
    });
    await page.reload({ waitUntil: "networkidle" });
    const text = await page.evaluate(() => document.body.innerText);
    const box = await page.locator("textarea").inputValue();
    const record = await page.evaluate(() => localStorage.getItem("stackcheck.session"));
    if (/checked \d+ service/i.test(text)) throw new Error("expired record still rendered the report");
    if (!/nginx:1\.27/.test(box)) throw new Error("compose not kept after expiry");
    if (record) throw new Error("expired record not removed");
    return { reportGone: true, composeKept: true, recordRemoved: true };
  });
  await page.screenshot({ path: `${OUT}/check2-ttl-expired.png` });
  await ctx.close();
}

// ---------- edge 2: localStorage unavailable ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  await ctx.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  await page.goto(URL, { waitUntil: "networkidle" });
  await check("edge2-storage-blocked", async () => {
    const custom = "services:\n  mything:\n    image: nginx:1.27\n";
    await page.locator("textarea").fill(custom);
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForFunction(() => /checked \d+ service/i.test(document.body.innerText));
    if (errs.length) throw new Error("console errors with storage blocked: " + errs.join(" | "));
    // Reset to Example still works
    const back = page.locator("button, a").filter({ hasText: /check another stack/i }).first();
    if (await back.isVisible().catch(() => false)) {
      await back.click();
      const reset = page.locator("button").filter({ hasText: /reset to example/i }).first();
      if (await reset.isVisible().catch(() => false)) {
        await reset.click();
        const box = await page.locator("textarea").inputValue();
        if (!/postgres:16\.4/.test(box)) throw new Error("Reset did not restore Example");
      }
    }
    return { completedInSession: true, pageErrors: errs.length };
  });
  await ctx.close();
}

fs.writeFileSync(`${OUT}/sprint01-residuals.json`, JSON.stringify({ results }, null, 2));
console.table(results.map(({ name, ok, detail, error }) => ({ name, ok, detail: detail ? JSON.stringify(detail).slice(0, 130) : "", error: (error || "").slice(0, 120) })));
await browser.close();
process.exit(results.every((r) => r.ok) ? 0 : 1);
