// sprint-01 walk part 3: check 7 (mock live relabel), check 8 (real GitHub 401), edge 1 (token after F5),
// edge 3 (altered comment), P2 re-test (token-form shadowing).
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const MOCK_APP = "http://localhost:5180"; // GITHUB_API_BASE=mock default mode
const REAL_APP = "http://localhost:5181"; // default base -> real api.github.com
const ALTER_APP = "http://localhost:5182"; // GITHUB_API_BASE=mock --alter-comment
const OUT = process.env.OUT || "evidence/eval/sprint-01-r1";
fs.mkdirSync(OUT, { recursive: true });

const QUIET_COMPOSE = "services:\n  alpine:\n    image: alpine:3.20\n  hello:\n    image: hello-world:latest\n";

const browser = await chromium.launch();
const results = { errors: [] };
const record = (name, data) => {
  results[name] = data;
  fs.writeFileSync(`${OUT}/walk-live.json`, JSON.stringify(results, null, 2));
};

async function freshPage(url, viewport = { width: 1366, height: 625 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url, { waitUntil: "networkidle" });
  return { ctx, page, errors };
}

const runExample = async (page) => {
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
};

const text = (page) => page.evaluate(() => document.body.innerText);
const cardCount = (page) => page.evaluate(() => document.querySelectorAll(".card-list > *").length);

// ---------------- CHECK 7: mock live relabel (default mode) ----------------
{
  const { ctx, page, errors } = await freshPage(MOCK_APP);
  await runExample(page);
  const before = await text(page);
  await page.screenshot({ path: `${OUT}/check7-cached-before-token.png`, fullPage: false });
  await page.fill("#github-token", "stackcheck-mock-token");
  await page.getByRole("button", { name: /check github now/i }).click();
  await page.waitForFunction(() => /live, checked/.test(document.body.innerText), null, { timeout: 20000 });
  await page.waitForTimeout(600);
  const after = await text(page);
  await page.screenshot({ path: `${OUT}/check7-live-relabel.png`, fullPage: false });
  const liveLabelText = await page.evaluate(() => document.querySelector(".data-label")?.textContent?.trim());
  const quotesStillChecked = (after.match(/quote checked against the issue body, word for word/g) || []).length;
  const dropCounter = await page.evaluate(() => document.querySelector(".drop-counter")?.textContent?.trim());
  const quoteBlocks = await page.evaluate(() =>
    [...document.querySelectorAll("blockquote, .quote-block, .quote")].map((q) => (q.textContent || "").slice(0, 100)).slice(0, 8)
  );
  record("check7-mock-live", {
    cachedLabelBefore: /cached as of 2026-12-02/.test(before),
    footerDataLabelBecameLive: liveLabelText,
    emptyStateNoteInAfter: (after.match(/Results are [^\n]*/) || [])[0] || null,
    noCachedAsOfRemains: !/cached as of/i.test(after),
    noCachedWordingAnywhere: !/cached/i.test(after),
    quotesStillCheckedCount: quotesStillChecked,
    dropCounterAfterLive: dropCounter,
    cardsOnScreen: await cardCount(page),
    reportTextAfterLive: after.slice(0, 1500),
    quoteBlocks,
    consoleErrors: errors,
  });
  await ctx.close();
}

// ---------------- CHECK 7b: empty-state note relabels (nothing-reported stack) ----------------
{
  const { ctx, page, errors } = await freshPage(MOCK_APP);
  await page.fill("#compose", QUIET_COMPOSE);
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
  const cachedNote = await page.evaluate(() => document.querySelector(".empty-state")?.innerText || null);
  await page.screenshot({ path: `${OUT}/check7b-quiet-stack-cached.png`, fullPage: false });
  await page.fill("#github-token", "stackcheck-mock-token");
  await page.getByRole("button", { name: /check github now/i }).click();
  await page.waitForFunction(() => /Results are live, checked/.test(document.body.innerText), null, { timeout: 20000 });
  const liveNote = await page.evaluate(() => document.querySelector(".empty-state")?.innerText || null);
  const afterText = await text(page);
  await page.screenshot({ path: `${OUT}/check7b-quiet-stack-live.png`, fullPage: false });
  record("check7b-empty-state-note", {
    cachedNoteBefore: cachedNote,
    liveNoteAfter: liveNote,
    noCachedAsOfRemains: !/cached as of/i.test(afterText),
    consoleErrors: errors,
  });
  await ctx.close();
}

// ---------------- EDGE 1: token on the F5-restored report ----------------
{
  const { ctx, page, errors } = await freshPage(MOCK_APP);
  await runExample(page);
  await page.reload({ waitUntil: "networkidle" }); // report restored from session
  const restored = await text(page);
  const restoredOk = /Checked 5 services — 2 with reports/.test(restored);
  await page.fill("#github-token", "stackcheck-mock-token");
  await page.getByRole("button", { name: /check github now/i }).click();
  await page.waitForFunction(() => /live, checked/.test(document.body.innerText), null, { timeout: 20000 });
  await page.waitForTimeout(600);
  const afterLive = await text(page);
  const cards = await cardCount(page);
  const jellyfinCards = (afterLive.match(/jellyfin\/jellyfin:12\.3/g) || []).length;
  await page.screenshot({ path: `${OUT}/edge1-token-after-f5.png`, fullPage: false });
  record("edge1-token-after-f5", {
    reportWasRestoredBeforeToken: restoredOk,
    cardCountAfterLive: cards,
    duplicateJellyfinCards: jellyfinCards,
    noStaleCachedLabel: !/cached as of/i.test(afterLive),
    liveLabelPresent: /live, checked/.test(afterLive),
    dropCounter: (afterLive.match(/Claims dropped by the quote check: \d+/) || [])[0],
    consoleErrors: errors,
  });
  await ctx.close();
}

// ---------------- CHECK 8 + P2 re-test: real GitHub 401, then empty resubmit ----------------
{
  const { ctx, page, errors } = await freshPage(REAL_APP);
  await runExample(page);
  const cachedBefore = await text(page);
  await page.fill("#github-token", "ghp_evaluator_invalid_token_9f3");
  await page.getByRole("button", { name: /check github now/i }).click();
  await page.waitForFunction(() => /GitHub did not accept that token/.test(document.body.innerText), null, { timeout: 30000 });
  const after401 = await text(page);
  await page.screenshot({ path: `${OUT}/check8-real-github-401.png`, fullPage: false });
  const liveIndicators = await page.evaluate(() => ({
    dataLiveClass: !!document.querySelector(".data-live"),
    liveText: /live, checked/i.test(document.body.innerText),
  }));
  record("check8-real-github-401", {
    messageShown: (after401.match(/GitHub did not accept that token[^\n]*/) || [])[0] || null,
    cachedLabelsKept: /cached as of 2026-12-02/.test(after401),
    nothingReportedNoteKept: /Results come from saved data fetched 2026-12-02/.test(after401) || cachedBefore.includes("Results come from saved data fetched"),
    noLiveIndicator: !liveIndicators.dataLiveClass && !liveIndicators.liveText,
    quotesStillRendered: /quote checked against the issue body, word for word/.test(after401),
    consoleErrors: errors,
  });

  // ---- P2 re-test: empty resubmit after a failed token attempt ----
  await page.getByRole("button", { name: /check github now/i }).click(); // empty field this time
  await page.waitForTimeout(700);
  const emptySubmitText = await page.evaluate(() => document.querySelector(".token-message")?.textContent?.trim());
  await page.screenshot({ path: `${OUT}/retest-p2-empty-token-message.png`, fullPage: false });
  record("retest-p2-token-shadowing", {
    emptyTokenFieldResubmitShowsFreshMessage: emptySubmitText,
    passes: emptySubmitText === "Add a read-only token first.",
  });
  await ctx.close();
}

// ---------------- EDGE 3: altered comment -> claim dropped and counted ----------------
{
  const { ctx, page, errors } = await freshPage(ALTER_APP);
  await runExample(page);
  const before = await text(page);
  const dropBefore = (before.match(/Claims dropped by the quote check: \d+/) || [])[0];
  await page.fill("#github-token", "stackcheck-mock-token");
  await page.getByRole("button", { name: /check github now/i }).click();
  await page.waitForFunction(() => /live, checked/.test(document.body.innerText), null, { timeout: 20000 });
  await page.waitForTimeout(800);
  const after = await text(page);
  await page.screenshot({ path: `${OUT}/edge3-altered-comment-live.png`, fullPage: false });
  await page.screenshot({ path: `${OUT}/edge3-altered-comment-live-full.png`, fullPage: true });
  record("edge3-altered-comment", {
    dropBefore,
    dropAfter: (after.match(/Claims dropped by the quote check: \d+/) || [])[0],
    iCanConfirmDropped: !/I can confirm this\./.test(after),
    jellyfinCardStillShowsIssueBodyQuote: /\/config\/encoding\.xml/.test(after),
    giteaCardStillVerified: /Missing documentation of breaking change/.test(after),
    liveLabelPresent: /live, checked/.test(after),
    summaryLine: (after.match(/Checked \d+ services — \d+ with reports/) || [])[0],
    fullText: after.slice(0, 2000),
    consoleErrors: errors,
  });
  await ctx.close();
}

fs.writeFileSync(`${OUT}/walk-live.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
await browser.close();
process.exit(0);
