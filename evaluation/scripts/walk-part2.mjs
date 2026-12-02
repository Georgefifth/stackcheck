// sprint-01 walk part 2: check 1 (F5 report restore), check 2 (TTL expiry), check 3 (Reset to Example),
// edge 5 (draft F5 + mid-check F5), check 6 (scroll cue on long paste).
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = process.env.URL || "http://localhost:5173";
const OUT = process.env.OUT || "evidence/eval/sprint-01-r1";
fs.mkdirSync(OUT, { recursive: true });

const MY_COMPOSE = `services:
  jellyfin:
    image: jellyfin/jellyfin:12.3
  gitea:
    image: gitea/gitea:1.25.4
  nginx:
    image: nginx:1.27`;

const LONG_COMPOSE = Array.from({ length: 18 }, (_, i) =>
  i === 0 ? "services:" : `  service${i}:\n    image: nginx:1.2${i}`
).join("\n");

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

const results = { errors };
const record = (name, data) => {
  results[name] = data;
  fs.writeFileSync(`${OUT}/walk-persistence.json`, JSON.stringify(results, null, 2));
};
const apiCheckCount = () => requests.filter((r) => String(r.url || r).includes("/api/check")).length;
let requests = [];
page.on("request", (r) => requests.push(r.url()));

const innerText = () => page.evaluate(() => document.body.innerText);
const sessionRaw = () => page.evaluate(() => localStorage.getItem("stackcheck.session"));
const composeValue = () => page.evaluate(() => document.getElementById("compose")?.value ?? null);
const reportVisible = () => page.evaluate(() => /Checked \d+ services/.test(document.body.innerText));

// flash detector: record every heading mutation with performance.now()
const FLASH_OBSERVER = `
window.__flash = [];
(function () {
  try {
    const record = (t) => { window.__flash.push({ t: Math.round(performance.now()), text: String(t).slice(0, 80) }); };
    const scan = () => {
      document.querySelectorAll("h1, .summary-line, .token-head .data-label").forEach((el) => {
        const key = el.tagName + "|" + el.textContent.trim().slice(0, 60);
        if (!window.__flash.some((f) => f.key === key)) {
          window.__flash.push({ key, t: Math.round(performance.now()), text: el.textContent.trim().slice(0, 80) });
        }
      });
    };
    const mo = new MutationObserver(() => scan());
    const start = () => { mo.observe(document.documentElement, { childList: true, subtree: true }); scan(); };
    if (document.documentElement) start(); else document.addEventListener("readystatechange", start);
  } catch (e) { window.__flash.push({ err: String(e) }); }
})();`;

// ---------- run the example check ----------
await page.goto(URL, { waitUntil: "networkidle" });
requests = [];
await page.getByRole("button", { name: /check this stack/i }).click();
await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
await page.screenshot({ path: `${OUT}/check1-report-before-f5.png` });
const beforeText = await innerText();
record("report-before-f5", { text: beforeText.slice(0, 3000), apiChecksDuringRun: apiCheckCount() });

// ---------- CHECK 1: F5 while report on screen ----------
page.addInitScript(FLASH_OBSERVER);
requests = [];
await page.reload({ waitUntil: "networkidle" });
const afterText = await innerText();
const flash = await page.evaluate(() => window.__flash);
const sessionAfterF5 = await sessionRaw();
await page.screenshot({ path: `${OUT}/check1-report-after-f5.png` });
const composeInBoxAfterBack = await (async () => {
  const back = page.getByRole("button", { name: /check another stack/i });
  if (await back.isVisible().catch(() => false)) {
    await back.click();
    await page.waitForTimeout(200);
    const v = await composeValue();
    await page.screenshot({ path: `${OUT}/check1-compose-restored.png` });
    // return to the report for the next step? no: next steps want the check screen anyway.
    return v;
  }
  return null;
})();
record("check1-f5", {
  labelsIdenticalAfterF5: beforeText === afterText,
  apiChecksDuringReload: apiCheckCount(),
  flashLog: flash,
  checkScreenHeadingFlashed: flash.some((f) => /See what actually broke/i.test(f.text || "")),
  reportHeading: flash.find((f) => /Checked \d+ services/i.test(f.text || "")) || null,
  cachedLabelPresent: /cached as of 2026-12-02/.test(afterText),
  liveLabelAbsent: !/live, checked/i.test(afterText),
  sessionRecordStillThere: !!sessionAfterF5,
  composeRestoredInBoxAfterBack: composeInBoxAfterBack,
  composeRestoredIsExample:
    (composeInBoxAfterBack || "").includes("postgres:16.4") && (composeInBoxAfterBack || "").includes("redis:7.2"),
});

// ---------- CHECK 2: TTL expiry ----------
// From the check screen (we are there after "Check another stack"), paste MY_COMPOSE, run a check.
await page.fill("#compose", MY_COMPOSE);
await page.getByRole("button", { name: /check this stack/i }).click();
await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
const sessionBeforeTTL = await sessionRaw();
await page.screenshot({ path: `${OUT}/check2-report-with-my-compose.png` });
// age the record past the 30-minute TTL
await page.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem("stackcheck.session"));
  raw.savedAt = Date.now() - 31 * 60 * 1000;
  raw.expiresAt = Date.now() - 60 * 1000; // also already past
  localStorage.setItem("stackcheck.session", JSON.stringify(raw));
});
await page.reload({ waitUntil: "networkidle" });
const afterTTLText = await innerText();
const sessionAfterTTL = await sessionRaw();
const composeAfterTTL = await composeValue();
await page.screenshot({ path: `${OUT}/check2-after-expired-reload.png` });
record("check2-ttl", {
  sessionExistedBefore: !!sessionBeforeTTL,
  landedOnCheckScreen: /See what actually broke when people upgraded each pinned image/.test(afterTTLText),
  noReportRendered: !/Checked \d+ services/.test(afterTTLText),
  expiredRecordRemoved: sessionAfterTTL === null,
  composeBoxStillHoldsUserText: composeAfterTTL === MY_COMPOSE,
  composeAfterTTL,
});

// ---------- CHECK 3: Reset to Example ----------
// box currently holds MY_COMPOSE (non-example), so the Reset control should be visible
const resetBtn = page.getByRole("button", { name: /reset to example/i });
const resetVisible = await resetBtn.isVisible().catch(() => false);
let resetStyles = null;
if (resetVisible) {
  resetStyles = await page.evaluate(() => {
    const el = [...document.querySelectorAll("button")].find((b) => /reset to example/i.test(b.innerText));
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundColor, border: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`, color: cs.color, h: el.getBoundingClientRect().height };
  });
  await page.screenshot({ path: `${OUT}/check3-reset-button.png` });
  await resetBtn.click();
  await page.waitForTimeout(200);
}
const composeAfterReset = await composeValue();
const exampleBadgeVisible = await page.evaluate(() => !!document.querySelector(".example-badge"));
await page.screenshot({ path: `${OUT}/check3-after-reset.png` });
// session must be cleared: F5 now lands on the Example check screen with no report
await page.reload({ waitUntil: "networkidle" });
const afterResetF5Text = await innerText();
const sessionAfterResetF5 = await sessionRaw();
const composeAfterResetF5 = await composeValue();
await page.screenshot({ path: `${OUT}/check3-after-reset-f5.png` });
record("check3-reset", {
  resetControlVisibleWhenNonExample: resetVisible,
  resetStyles,
  resetIsQuietOutlinedPill: resetStyles ? resetStyles.bg === "rgba(0, 0, 0, 0)" || resetStyles.bg === "rgb(247, 245, 240)" : null,
  boxShowsExampleAfterReset: (composeAfterReset || "").includes("postgres:16.4"),
  exampleBadgeBack: exampleBadgeVisible,
  f5AfterResetLandsOnCheckScreen: /See what actually broke when people upgraded each pinned image/.test(afterResetF5Text),
  f5AfterResetNoReport: !/Checked \d+ services/.test(afterResetF5Text),
  sessionClearedByReset: sessionAfterResetF5 === null,
  composeAfterResetF5,
});

// ---------- CHECK 6: long paste scrolls with a visible cue ----------
await page.fill("#compose", LONG_COMPOSE);
await page.waitForTimeout(300);
const longBox = await page.evaluate(() => {
  const ta = document.getElementById("compose");
  const cue = [...document.querySelectorAll("p, span, div")].find((el) => el.offsetParent !== null && /scroll|more|lines hidden|hidden below/i.test(el.textContent || "") && el.children.length === 0);
  return {
    scrollHeight: ta.scrollHeight, clientHeight: ta.clientHeight, overflows: ta.scrollHeight > ta.clientHeight,
    cueText: cue ? cue.textContent.trim() : null,
    anyHint: document.body.innerText.match(/[^\n]*(hidden|scroll)[^\n]*/gi),
  };
});
await page.screenshot({ path: `${OUT}/check6-long-paste-cue.png` });
record("check6-long-paste", longBox);

// ---------- EDGE 5a: draft paste + F5 (no check) ----------
await page.fill("#compose", MY_COMPOSE);
await page.reload({ waitUntil: "networkidle" });
const draftAfterF5 = await composeValue();
const draftTextAfterF5 = await innerText();
await page.screenshot({ path: `${OUT}/edge5-draft-f5.png` });
record("edge5a-draft-f5", {
  pasteSurvivedF5: draftAfterF5 === MY_COMPOSE,
  noReportRendered: !/Checked \d+ services/.test(draftTextAfterF5),
  landedOnCheckScreen: /See what actually broke when people upgraded each pinned image/.test(draftTextAfterF5),
  draftAfterF5,
});

// ---------- EDGE 5b: F5 while a check is still running ----------
// clear any saved session + draft-cache first, then start a check and reload mid-flight
await page.evaluate(() => { localStorage.clear(); });
await page.reload({ waitUntil: "networkidle" });
await page.fill("#compose", MY_COMPOSE);
await page.route("**/api/check", async (route) => {
  await new Promise((r) => setTimeout(r, 2500));
  await route.continue();
});
requests = [];
await page.getByRole("button", { name: /check this stack/i }).click();
await page.waitForTimeout(600); // mid-check (response delayed 2.5s)
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(400);
const midAfterF5 = await composeValue();
const midText = await innerText();
await page.screenshot({ path: `${OUT}/edge5-midcheck-f5.png` });
record("edge5b-midcheck-f5", {
  reloadHappenedWhileCheckInFlight: true,
  pasteSurvivedMidCheckF5: midAfterF5 === MY_COMPOSE,
  noReportRendered: !/Checked \d+ services/.test(midText),
  landedOnCheckScreen: /See what actually broke when people upgraded each pinned image/.test(midText),
});

record("console-errors", errors);
console.log(JSON.stringify(results, null, 2));
await browser.close();
process.exit(0);
