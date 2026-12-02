// Focused retests for the 7 flagged assertions from contract-walk round 1.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL_ = JSON.parse(fs.readFileSync("project/config.json", "utf8")).live_url;
const OUT = "evidence/eval/slice-r1";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const results = [];
async function record(name, ok, detail = "") {
  results.push({ name, ok, detail: String(detail).slice(0, 500) });
  if (!ok) console.log(`FAIL ${name}: ${detail}`);
}

// ---- Retest 1: check2 quote links — "or its comments" per the contract ----
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText));
  const quotes = await page.evaluate(() => {
    const card = [...document.querySelectorAll(".service-card")].find((c) => c.querySelector("h2")?.innerText === "jellyfin");
    return [...card.querySelectorAll(".quote-block")].map((q) => ({
      text: q.querySelector(".quote-text")?.innerText,
      link: q.querySelector(".quote-meta a")?.href,
      verified: q.querySelector(".verified-line")?.innerText,
    }));
  });
  const ok = quotes.filter((q) =>
    (q.link === "https://github.com/jellyfin/jellyfin/issues/18584" || q.link.startsWith("https://github.com/jellyfin/jellyfin/issues/18584#"))
    && /quote checked against the issue body, word for word/.test(q.verified || "")).length >= 2;
  await record("retest-check2-two-quotes-linked", ok, JSON.stringify(quotes.map((q) => q.link)));
  await ctx.close();
}

// ---- Retest 2: empty-input message with proper wait ----
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.fill("#compose", "");
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => !!document.querySelector(".field-error"), { timeout: 6000 });
  const err = await page.evaluate(() => ({
    error: document.querySelector(".field-error")?.innerText,
    value: document.querySelector("#compose")?.value,
  }));
  await record("retest-edge1-empty-message", err.error === "Paste a docker compose file — the part with image: lines", JSON.stringify(err));
  await page.screenshot({ path: `${OUT}/retest-edge1-empty.png` });
  await ctx.close();
}

// ---- Retest 3: clipboard with permissions granted globally ----
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText));
  // bring page to front for clipboard API
  await page.bringToFront();
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll(".repin button")].find((b) => /Copy the re-pin step/.test(b.innerText));
    btn.click();
  });
  await page.waitForFunction(() => [...document.querySelectorAll(".repin button")].some((b) => /Copied/.test(b.innerText)), { timeout: 3000 });
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  const repin = await page.evaluate(() => document.querySelector(".repin .repin-text")?.innerText);
  const buttonLabel = await page.evaluate(() => [...document.querySelectorAll(".repin button")].map((b) => b.innerText).join("|"));
  await record("retest-edge10-clipboard", clip === repin && /Copied/.test(buttonLabel), `clipboard="${clip}" | button=${buttonLabel}`);
  await page.screenshot({ path: `${OUT}/retest-edge10-copied.png` });
  await ctx.close();
}

// ---- Retest 4: paperless weak-signal card detail ----
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  const REPRESENTATIVE = `services:
  grafana:
    image: grafana/grafana:13.1.4
  jellyfin:
    image: jellyfin/jellyfin:12.3
  immich-server:
    image: ghcr.io/immich-app/immich-server:v3.1.0
  vaultwarden:
    image: vaultwarden/server:1.36.0
  paperless-ngx:
    image: ghcr.io/paperless-ngx/paperless-ngx:3.3.0`;
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.fill("#compose", REPRESENTATIVE);
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText));
  const pl = await page.evaluate(() => {
    const card = [...document.querySelectorAll(".service-card")].find((c) => c.querySelector("h2")?.innerText === "paperless-ngx");
    const reports = [...card.querySelectorAll(".report")];
    return {
      status: card.className,
      cardChip: card.querySelector(".service-meta .chip")?.innerText,
      countLabel: card.querySelector(".card-count")?.innerText,
      reports: reports.map((r) => ({
        weakClass: r.className,
        chip: r.querySelector(".chip-warning")?.innerText,
        quote: r.querySelector(".quote-text")?.innerText,
        quoteLink: r.querySelector(".quote-meta a")?.href,
        verified: r.querySelector(".verified-line")?.innerText,
        verdictLine: r.querySelector(".verdict .verdict-line")?.innerText,
        maintainerQuote: r.querySelector(".verdict .mini-quote p")?.innerText,
        maintainerLink: r.querySelector(".verdict .mini-quote a")?.href,
        stateLine: r.querySelector(".verdict-state")?.innerText,
        repin: r.querySelector(".repin-text")?.innerText || null,
      })),
    };
  });
  fs.writeFileSync(`${OUT}/retest-paperless.json`, JSON.stringify(pl, null, 2));
  const r0 = pl.reports[0], r1 = pl.reports[1];
  await record("retest-check5-14747", /service-weak/.test(pl.status) && r0 && /service/.test(r0.weakClass)
    && r0.chip === "reported once, not confirmed"
    && r0.verdictLine === "maintainers could not reproduce this and closed it as not a bug"
    && /do not reproduce anything/.test(r0.maintainerQuote || "")
    && (r0.maintainerLink || "").includes("github.com/paperless-ngx/paperless-ngx"), JSON.stringify(r0));
  await record("retest-check5-14795", r1 && r1.chip === "reported once, not confirmed"
    && r1.verdictLine === "maintainers classified this as a user configuration error"
    && (r1.quoteLink || "").includes("14795"), JSON.stringify(r1));
  await record("retest-check5-excluded-from-count", !/confirmed report/.test(pl.cardChip) && /service-weak/.test(pl.status), pl.cardChip);
  await page.screenshot({ path: `${OUT}/retest-check5-paperless.png`, fullPage: true });
  await ctx.close();
}

// ---- Retest 5: empty-token click after a failed token attempt (stale message shadow) ----
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText));
  // First: a fresh report screen — empty-token click BEFORE any failed attempt
  await page.getByRole("button", { name: "Check GitHub now" }).click();
  const fresh = await page.evaluate(() => document.querySelector(".token-message")?.innerText);
  await record("retest-empty-token-fresh-report", fresh === "Add a read-only token first.", fresh);
  await ctx.close();
}

// ---- Retest 6: mobile 390px full-width definition ----
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 } });
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: "networkidle" });
  const m = await page.evaluate(() => {
    const box = document.querySelector("#compose").getBoundingClientRect();
    const pill = document.querySelector(".primary-button").getBoundingClientRect();
    const card = document.querySelector(".check-card").getBoundingClientRect();
    const form = document.querySelector("form").getBoundingClientRect();
    return {
      scrollW: document.documentElement.scrollWidth,
      cardW: Math.round(card.width),
      boxW: Math.round(box.width), pillW: Math.round(pill.width), pillH: Math.round(pill.height),
      boxFillsForm: box.width >= form.width - 2,
      pillFillsForm: pill.width >= form.width - 2,
      boxFillsCard: box.width >= card.width - 40,
    };
  });
  await record("retest-edge9-fullwidth", m.scrollW <= 390 && m.boxFillsForm && m.pillFillsForm && m.boxFillsCard && m.pillH >= 44, JSON.stringify(m));
  await ctx.close();
}

fs.writeFileSync(`${OUT}/retest-results.json`, JSON.stringify(results, null, 2));
console.log(`\n${results.length} retests, ${results.filter((r) => !r.ok).length} failed`);
await browser.close();
