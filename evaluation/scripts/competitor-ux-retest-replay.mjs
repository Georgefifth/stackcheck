// Evaluator replay: competitor-ux retest — same task as baseline, revised slice.
// Run from project root: node evaluation/scripts/competitor-ux-retest-replay.mjs
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = "http://localhost:5173";
const OUT = "evidence/eval/competitor-ux-retest";
fs.mkdirSync(OUT, { recursive: true });

// Exact starting input: the compose block from the committed representative stack.
const stackFile = fs.readFileSync("evidence/representative-stack.yml", "utf8");
const compose = stackFile.match(/^compose: \|\n((?:  .*\n|\n)+?)(?=^services:)/m)[1]
  .split("\n").map((l) => l.replace(/^  /, "")).join("\n").trim();
fs.writeFileSync(`${OUT}/replay-input-compose.yml`, compose + "\n");

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
const failedRequests = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
page.on("requestfailed", (r) => failedRequests.push(`${r.url()} ${r.failure()?.errorText}`));
page.on("response", (r) => r.status() >= 400 && failedRequests.push(`${r.status()} ${r.url()}`));

const obs = { url: URL, viewport: "1366x625", scale: 1, date: new Date().toISOString(), actions: [] };

// --- Action 1: open fresh (clean context, no localStorage) ---
await page.goto(URL, { waitUntil: "networkidle" });
await page.screenshot({ path: `${OUT}/replay-first.png` });
obs.actions.push({ n: 1, action: "open http://localhost:5173 (clean context)", at: Date.now() });
const landingText = (await page.locator("body").innerText()).slice(0, 600);
obs.landingText = landingText;

// --- Action 2: paste the representative compose stack ---
const textarea = page.locator("textarea").first();
await textarea.fill(compose);
obs.actions.push({ n: 2, action: "paste representative compose stack (5 services, jellyfin/jellyfin:12.3)" });

// --- Action 3: click the primary action ---
const checkBtn = page.getByRole("button", { name: /check this stack/i });
await checkBtn.click();
const t0 = Date.now();
await page.getByText(/Checked 5 services/).first().waitFor({ timeout: 10000 });
const renderMs = Date.now() - t0;
obs.actions.push({ n: 3, action: "click 'Check this stack'", renderMs });
await page.waitForTimeout(150); // settle

// --- Action 4 (the baseline needed a scroll here) — this replay reads the FIRST results screen unscrolled ---
const resultsFoldShot = `${OUT}/replay-outcome-fold.png`;
await page.screenshot({ path: resultsFoldShot });

const foldH = 625;
const yOf = async (text) => {
  const loc = page.getByText(text, { exact: false }).first();
  if (!(await loc.count())) return null;
  const bb = await loc.boundingBox();
  return bb ? { top: Math.round(bb.y), bottom: Math.round(bb.y + bb.height), inFold: bb.y < foldH && bb.y + bb.height <= foldH + 1 } : null;
};

obs.summary = await yOf("Checked 5 services");
obs.countLine = await yOf("2 users reported hardware acceleration silently reset");
obs.stamp = await yOf("Not in the release notes");
obs.notesEvidence = await yOf("What the v12.4 release notes say");
obs.firstQuote = await yOf("quote checked against the issue body");
obs.relatedLine = await yOf("Related report, not counted");
obs.repinStep = await yOf("stay on jellyfin/jellyfin:12.3");

// Card order + card geometry straight from the DOM (independent of the builder's trace)
obs.cardOrder = await page.evaluate(() => {
  const heads = [...document.querySelectorAll("h1,h2,h3,h4,[class*='card'] h1,[class*='card'] h2,[class*='card'] h3,[class*='card'] h4")];
  const named = heads.filter((h) => /grafana|jellyfin|immich|vaultwarden|paperless/i.test(h.textContent));
  return named.map((h) => ({ title: h.textContent.trim(), y: Math.round(h.getBoundingClientRect().y) }));
});

// Sort toggle default state
obs.sortToggle = await page.evaluate(() => {
  const el = [...document.querySelectorAll("label,button,input,[role='switch'],[role='checkbox']")].find((e) => /sort by risk/i.test(e.textContent || ""));
  if (!el) return null;
  const input = el.tagName === "INPUT" ? el : el.querySelector("input");
  const pressed = el.getAttribute("aria-checked") || el.getAttribute("aria-pressed");
  return {
    labelText: el.textContent.trim(),
    inputChecked: input ? input.checked : null,
    ariaChecked: pressed,
    className: String(el.className),
  };
});

// In-card element order for the jellyfin card (does the stamp sit above the quote blocks?)
obs.jellyfinCardOrder = await page.evaluate(() => {
  const cards = [...document.querySelectorAll("body *")].filter((e) => e.children.length > 3 && /jellyfin/i.test(e.textContent) && /2 users reported/i.test(e.textContent) && /Not in the release notes/i.test(e.textContent));
  if (!cards.length) return null;
  const card = cards.sort((a, b) => a.innerHTML.length - b.innerHTML.length)[0];
  const rect = card.getBoundingClientRect();
  const wanted = [
    ["chip", /confirmed report/i],
    ["countLine", /2 users reported/i],
    ["stamp", /Not in the release notes/i],
    ["notesEvidence", /What the v12.4 release notes say/i],
    ["quote1", /quote checked against the issue body, word for word/i],
    ["confirmQuote", /I can confirm this/i],
    ["related", /Related report, not counted/i],
    ["verdict", /maintainer verdict/i],
    ["repin", /stay on jellyfin\/jellyfin:12\.3/i],
  ];
  return {
    cardTop: Math.round(rect.y),
    cardHeight: Math.round(rect.height),
    order: wanted.map(([k, re]) => {
      const el = [...card.querySelectorAll("h1,h2,h3,h4,p,div,span,li,blockquote,pre")].find((e) => e.children.length === 0 && re.test(e.textContent || ""));
      return el ? [k, Math.round(el.getBoundingClientRect().y)] : [k, null];
    }),
  };
});

// Full first-results-screen visible text (what a user reads without scrolling)
obs.foldText = await page.evaluate(() => document.documentElement.innerText);

// --- Regression: scroll to the re-pin step, verify it and the copy button still work ---
const repin = page.getByText(/stay on jellyfin\/jellyfin:12\.3/i).first();
await repin.scrollIntoViewIfNeeded();
await page.waitForTimeout(100);
await page.screenshot({ path: `${OUT}/replay-outcome-repin.png` });
const jellyRegion = page.getByRole("region", { name: "jellyfin" });
const copyBtn = jellyRegion.getByRole("button", { name: /copy the re-pin step/i });
obs.repin = {
  text: (await repin.textContent()).trim(),
  copyButtonCount: (await page.getByRole("button", { name: /copy the re-pin step/i }).count()),
  copyButtonVisible: (await copyBtn.count()) > 0,
  copyButtonY: (await copyBtn.count()) ? Math.round((await copyBtn.boundingBox()).y) : null,
};
// Actually click copy (baseline verified it; regression check)
await copyBtn.click();
obs.copyClicked = true;
await page.waitForTimeout(150);
const toast = (await page.locator("body").innerText()).match(/copied[^.\n]*/i);
obs.copyToast = toast ? toast[0] : null;

// Regression: paperless weak-signal card must not count as confirmed (summary consistency)
obs.summaryLine = (await page.getByText(/Checked 5 services/).first().textContent()).trim();

obs.consoleErrors = errors;
obs.failedRequests = failedRequests;
fs.writeFileSync(`${OUT}/replay-observations.json`, JSON.stringify(obs, null, 2));
console.log(JSON.stringify({
  renderMs,
  summary: obs.summary,
  countLine: obs.countLine,
  stamp: obs.stamp,
  notesEvidence: obs.notesEvidence,
  firstQuote: obs.firstQuote,
  relatedLine: obs.relatedLine,
  repinStep: obs.repinStep,
  cardOrder: obs.cardOrder,
  sortToggle: obs.sortToggle,
  jellyfinCardOrder: obs.jellyfinCardOrder,
  repin: obs.repin,
  copyToast: obs.copyToast,
  summaryLine: obs.summaryLine,
  consoleErrors: errors,
  failedRequests,
}, null, 2));
await browser.close();
process.exit(errors.length || failedRequests.length ? 1 : 0);
