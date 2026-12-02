#!/usr/bin/env node
// Sprint-01 self-check: persistence (F5 restore, TTL expiry, Reset to Example),
// the design craft lift (brand mark, pill hierarchy, fold fit at 1366x625,
// scroll cue) and the 390px layout. Writes evidence/sprint-01/.
//
//   node scripts/browser/sprint01-check.mjs [http://localhost:5173]

import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const URL_BASE = process.argv[2] || "http://localhost:5173";
const OUT = path.resolve("evidence/sprint-01");
fs.mkdirSync(OUT, { recursive: true });

const EXAMPLE = `services:
  jellyfin:
    image: jellyfin/jellyfin:12.3
  gitea:
    image: gitea/gitea:1.25.4
  nginx:
    image: nginx:1.27
  redis:
    image: redis:7.2
  postgres:
    image: postgres:16.4
`;
const CUSTOM = `services:
  grafana:
    image: grafana/grafana:13.1.4
`;

const results = {};
let failures = 0;
function record(name, ok, detail) {
  results[name] = { ok, ...(detail ? { detail } : {}) };
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` — ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`);
}

const browser = await chromium.launch();

async function newContext(initScript) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  if (initScript) await context.addInitScript(initScript);
  const page = await context.newPage();
  return { context, page };
}

// ---------------------------------------------------------------- fold + design
{
  const { context, page } = await newContext();
  await page.goto(URL_BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);

  const pill = await page.locator(".primary-button").boundingBox();
  record("check5-pill-above-fold", pill && pill.y + pill.height <= 625, pill ? { bottom: Math.round(pill.y + pill.height) } : "no pill");

  const box = await page.evaluate(() => {
    const el = document.getElementById("compose");
    return { scrollH: el.scrollHeight, clientH: el.clientHeight, lines: el.value.split("\n").length };
  });
  record("check5-example-fits-box", box.scrollH <= box.clientH + 1, box);
  const cueHidden = await page.locator(".scroll-cue").count();
  record("check6-example-needs-no-cue", cueHidden === 0);

  const buttons = await page.evaluate(() =>
    [...document.querySelectorAll("button")].map((b) => ({
      cls: b.className,
      label: b.textContent.trim().slice(0, 30),
      bg: getComputedStyle(b).backgroundColor,
    })),
  );
  const filled = buttons.filter((b) => !["rgba(0, 0, 0, 0)", "transparent"].includes(b.bg));
  record("check5-one-filled-pill", filled.length === 1 && filled[0].cls.includes("primary-button"), { filled });

  const mark = await page.evaluate(() => {
    const svg = document.querySelector("svg.brand-mark");
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    return {
      width: Math.round(r.width),
      height: Math.round(r.height),
      shapes: svg.querySelectorAll("rect,path,circle,polygon").length,
      gradient: Boolean(svg.querySelector("linearGradient,radialGradient,image")),
    };
  });
  record("check4-brand-mark-check-screen", Boolean(mark && mark.width === 24 && mark.shapes <= 3 && !mark.gradient), mark);
  await page.screenshot({ path: path.join(OUT, "fold-1366x625.png") });
  await page.locator("svg.brand-mark").screenshot({ path: path.join(OUT, "brand-mark-24.png") });

  // scroll cue appears for a long paste, disappears for the example
  await page.locator("#compose").fill(`${CUSTOM.repeat(8)}  extra:\n    image: nginx:1.28\n`);
  const cueShown = await page.locator(".scroll-cue").count();
  record("check6-long-paste-shows-cue", cueShown === 1);
  await page.screenshot({ path: path.join(OUT, "scroll-cue-long-paste.png") });

  // Reset to Example (the box no longer holds the example)
  const resetVisible = await page.locator(".reset-button").count();
  await page.locator("#compose").fill(CUSTOM);
  const resetShown = await page.locator(".reset-button").isVisible();
  const badgeHidden = (await page.locator(".example-badge").count()) === 0;
  record("check3-reset-quiet-secondary", resetShown && badgeHidden, { resetVisible, resetShown, badgeHidden });
  await page.screenshot({ path: path.join(OUT, "reset-control.png") });

  await page.locator("#compose").fill(CUSTOM);
  await page.locator(".primary-button").click();
  await page.waitForSelector(".report-shell");
  await page.locator(".reset-button").count().catch(() => 0);
  await page.locator(".quiet-button").click(); // Check another stack
  await page.waitForSelector(".reset-button");
  await page.locator(".reset-button").click();
  const afterReset = await page.evaluate(() => ({
    value: document.getElementById("compose").value,
    badge: Boolean(document.querySelector(".example-badge")),
  }));
  const sessionAfterReset = await page.evaluate(() => window.localStorage.getItem("stackcheck.session"));
  await page.reload({ waitUntil: "networkidle" });
  const afterResetReload = await page.evaluate(() => ({
    report: Boolean(document.querySelector(".report-shell")),
    value: document.getElementById("compose").value,
  }));
  record(
    "check3-reset-restores-example-and-clears-report",
    afterReset.value === EXAMPLE && afterReset.badge && sessionAfterReset === null && !afterResetReload.report && afterResetReload.value === EXAMPLE,
    { afterReset, sessionAfterReset: sessionAfterReset ? "still set" : null, afterResetReload },
  );

  // Report screen keeps the same mark (check 4)
  await page.locator("#compose").fill(CUSTOM);
  await page.locator(".primary-button").click();
  await page.waitForSelector(".report-shell");
  const markReport = await page.evaluate(() => {
    const svg = document.querySelector("svg.brand-mark");
    return svg ? { shapes: svg.querySelectorAll("rect,path,circle,polygon").length } : null;
  });
  record("check4-brand-mark-report-screen", Boolean(markReport && markReport.shapes <= 3), markReport);

  await context.close();
}

// ---------------------------------------------------------------- F5 restore + labels stable
{
  const { context, page } = await newContext(() => {
    window.__sawCheckScreen = false;
    new MutationObserver(() => {
      if ([...document.querySelectorAll("h1")].some((h) => (h.textContent || "").startsWith("See what actually broke"))) {
        window.__sawCheckScreen = true;
      }
    }).observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  });
  let checkPosts = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/check") && r.method() === "POST") checkPosts += 1;
  });

  await page.goto(URL_BASE, { waitUntil: "networkidle" });
  await page.locator("#compose").fill(CUSTOM);
  await page.locator(".primary-button").click();
  await page.waitForSelector(".report-shell");
  const before = await page.evaluate(() => ({
    summary: document.querySelector(".report-header h1")?.textContent,
    label: document.querySelector(".data-label")?.textContent,
  }));
  const postsBefore = checkPosts;

  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({
    summary: document.querySelector(".report-header h1")?.textContent,
    label: document.querySelector(".data-label")?.textContent,
    sawCheckScreen: window.__sawCheckScreen,
  }));
  // The compose that produced the report must come back into the box: the box
  // lives on the check screen, so go back one step and read it there.
  await page.locator(".quiet-button").click();
  await page.waitForSelector("#compose");
  const restoredCompose = await page.evaluate(() => document.getElementById("compose").value);
  record(
    "check1-f5-restores-report-and-compose",
    Boolean(after.summary) && after.summary === before.summary && restoredCompose === CUSTOM && checkPosts === postsBefore && !after.sawCheckScreen,
    { before, after, restoredCompose: restoredCompose.slice(0, 40), reloadCheckPosts: checkPosts - postsBefore },
  );
  record("check1-labels-stable-after-reload", after.label === before.label && /cached as of 2026-12-02/.test(after.label || ""), { before: before.label, after: after.label });
  await page.screenshot({ path: path.join(OUT, "report-restored-after-f5.png") });

  // Edge 1: token submit from a restored report behaves (invalid token against the real default base)
  await page.locator("#compose").fill(CUSTOM);
  await page.locator(".primary-button").click();
  await page.waitForSelector(".report-shell");
  await page.locator("#github-token").fill("stackcheck-definitely-invalid");
  await page.locator(".token-row .secondary-button").click();
  await page.waitForSelector(".token-message");
  const edge1 = await page.evaluate(() => ({
    message: document.querySelector(".token-message")?.textContent,
    cards: document.querySelectorAll(".service-card").length,
    label: document.querySelector(".data-label")?.textContent,
  }));
  record(
    "edge1-token-from-restored-report",
    (edge1.message || "").includes("GitHub did not accept that token") && edge1.cards === 1 && /cached as of/.test(edge1.label || ""),
    edge1,
  );

  // Check 2: TTL expiry — both timestamp edits must expire the record
  for (const field of ["expiresAt", "savedAt"]) {
    if ((await page.locator(".report-shell").count()) > 0) await page.locator(".quiet-button").click();
    await page.locator("#compose").fill(CUSTOM);
    await page.locator(".primary-button").click();
    await page.waitForSelector(".report-shell");
    await page.evaluate((f) => {
      const raw = window.localStorage.getItem("stackcheck.session");
      const rec = JSON.parse(raw);
      rec[f] = rec[f] - 3 * 60 * 60 * 1000;
      window.localStorage.setItem("stackcheck.session", JSON.stringify(rec));
    }, field);
    await page.reload({ waitUntil: "networkidle" });
    const state = await page.evaluate(() => ({
      report: Boolean(document.querySelector(".report-shell")),
      value: document.getElementById("compose")?.value ?? null,
      session: window.localStorage.getItem("stackcheck.session"),
    }));
    record(
      `check2-ttl-expiry-via-${field}`,
      !state.report && state.value === CUSTOM && state.session === null,
      state,
    );
  }

  // New edge: draft paste survives F5 with no check run
  await page.locator("#compose").fill(CUSTOM);
  await page.reload({ waitUntil: "networkidle" });
  const draft = await page.evaluate(() => ({
    report: Boolean(document.querySelector(".report-shell")),
    value: document.getElementById("compose")?.value ?? null,
  }));
  record("edge5-draft-paste-survives-f5", !draft.report && draft.value === CUSTOM, draft);

  // New edge: F5 while a check is still running. The compose must be new to
  // both caches so the request is really in flight when F5 lands.
  await page.route("**/api/check", async (route) => {
    await new Promise((r) => setTimeout(r, 3000));
    await route.continue();
  });
  const midFill = `# mid-action ${Date.now()}\n${CUSTOM}`;
  await page.locator("#compose").fill(midFill);
  await page.locator(".primary-button").click();
  await page.waitForSelector(".loading-card");
  await page.reload({ waitUntil: "domcontentloaded" });
  const midAction = await page.evaluate(() => ({
    report: Boolean(document.querySelector(".report-shell")),
    value: document.getElementById("compose")?.value ?? null,
    session: window.localStorage.getItem("stackcheck.session"),
  }));
  record("edge5-f5-mid-check", !midAction.report && midAction.value === midFill, midAction);
  await page.unroute("**/api/check");
  await context.close();
}

// ---------------------------------------------------------------- storage unavailable
{
  const { context, page } = await newContext(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("storage denied", "SecurityError");
      },
    });
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL_BASE, { waitUntil: "networkidle" });
  await page.locator("#compose").fill(CUSTOM);
  await page.locator(".primary-button").click();
  const completed = await page.waitForSelector(".report-shell", { timeout: 10000 }).then(() => true).catch(() => false);
  await page.locator(".quiet-button").click();
  const resetShown = await page.locator(".reset-button").isVisible().catch(() => false);
  if (resetShown) await page.locator(".reset-button").click();
  const resetOk = await page.evaluate(() => document.getElementById("compose")?.value ?? null);
  record("edge2-no-storage-check-completes", completed && errors.length === 0 && resetOk === EXAMPLE, { completed, errors, resetOk });
  await context.close();
}

// ---------------------------------------------------------------- 390px
{
  const context = await browser.newContext({ viewport: { width: 390, height: 760 } });
  const page = await context.newPage();
  await page.goto(URL_BASE, { waitUntil: "networkidle" });
  const mobile = await page.evaluate(() => {
    const pill = document.querySelector(".primary-button").getBoundingClientRect();
    return {
      scrollW: document.documentElement.scrollWidth,
      bodyFont: getComputedStyle(document.body).fontSize,
      pillWidth: Math.round(pill.width),
      pillHeight: Math.round(pill.height),
      pillBottom: Math.round(pill.y + pill.height),
    };
  });
  record(
    "edge4-390px-layout",
    mobile.scrollW <= 390 && parseFloat(mobile.bodyFont) >= 16 && mobile.pillWidth >= 300 && mobile.pillHeight >= 44,
    mobile,
  );
  record("check5-pill-above-fold-390x760", mobile.pillBottom <= 760, { pillBottom: mobile.pillBottom });
  await page.screenshot({ path: path.join(OUT, "landing-390x760.png"), fullPage: false });
  await context.close();
}

await browser.close();

fs.writeFileSync(
  path.join(OUT, "persistence.json"),
  `${JSON.stringify(
    {
      tested_at: new Date().toISOString(),
      url: URL_BASE,
      ttl_ms: 30 * 60 * 1000,
      session_key: "stackcheck.session",
      draft_key: "stackcheck.compose",
      results,
    },
    null,
    2,
  )}\n`,
);
console.log(`\n${failures ? `${failures} FAILING check(s)` : "all checks ok"} — evidence in evidence/sprint-01/`);
process.exit(failures ? 1 : 0);
