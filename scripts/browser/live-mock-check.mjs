#!/usr/bin/env node
// Sprint-01 live-path check: closes contracts/slice.md check 7 honestly.
//
//   node scripts/browser/live-mock-check.mjs
//
// Verifies, end to end in a real browser:
//   1. the valid-token re-check re-labels every result "live, checked <time>"
//      against a loopback GitHub-compatible mock that serves ONLY real captured
//      payloads (evidence/fixtures-raw/), with the mock's fidelity diffed;
//   2. the quote-or-drop gate drops and counts a claim whose source changed
//      (the mock's --alter-comment mode);
//   3. the invalid-token path against REAL GitHub's 401 keeps cached labels.
//
// Writes evidence/live-mock/. Temporary servers on 5180-5182 / 4199-4200.

import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.resolve("evidence/live-mock");
fs.mkdirSync(OUT, { recursive: true });

const VALID_TOKEN = "stackcheck-mock-token";
// Byte-identical to app/src/example.ts EXAMPLE_COMPOSE (asserted by sprint01-check).
const EXAMPLE_COMPOSE = `services:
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

const results = {};
let failures = 0;
function record(name, ok, detail) {
  results[name] = { ok, ...(detail ? { detail } : {}) };
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` — ${typeof detail === "string" ? detail : JSON.stringify(detail).slice(0, 220)}` : ""}`);
}

function spawnNode(args, cwd, env = {}) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", () => {});
  child.stderr.on("data", () => {});
  return child;
}

async function waitFor(url, tries = 40) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 401) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

const children = [];
function cleanup() {
  for (const child of children) {
    try {
      child.kill("SIGTERM");
    } catch {
      // already gone
    }
  }
}
process.on("exit", cleanup);
process.on("SIGINT", () => {
  cleanup();
  process.exit(130);
});

// ---------------------------------------------------------------- mock fidelity (check 9)
function loadCaptures() {
  const rawDir = path.resolve("evidence/fixtures-raw");
  const issues = new Map();
  const comments = new Map();
  const keyOf = (url) => {
    const m = String(url || "").match(/github\.com\/repos\/([^/]+\/[^/]+)\/issues\/(\d+)/) || String(url || "").match(/github\.com\/([^/]+\/[^/]+)\/issues\/(\d+)/);
    return m ? `${m[1]}#${m[2]}` : null;
  };
  for (const file of fs.readdirSync(rawDir).sort()) {
    const data = JSON.parse(fs.readFileSync(path.join(rawDir, file), "utf8"));
    if (file.endsWith("-search.json")) {
      for (const item of data.items || []) {
        const key = keyOf(item.html_url);
        if (key) issues.set(key, item);
      }
    } else if (file.endsWith("-issue.json")) {
      const key = keyOf(data.html_url);
      if (key) issues.set(key, data);
    } else if (file.endsWith("-comments.json")) {
      for (const c of Array.isArray(data) ? data : [data]) {
        const key = keyOf(c.issue_url || c.html_url);
        if (!key) continue;
        if (!comments.has(key)) comments.set(key, []);
        comments.get(key).push(c);
      }
    }
  }
  return { issues, comments };
}

async function checkFidelity(base) {
  const { issues, comments } = loadCaptures();
  const noAuth = await fetch(`${base}/rate_limit`);
  const badAuth = await fetch(`${base}/repos/jellyfin/jellyfin/issues/18584`, { headers: { Authorization: "Bearer wrong" } });
  const findings = { no_token_status: noAuth.status, bad_token_status: badAuth.status, issues_identical: true, comments_identical: true, checked: 0 };

  for (const [key, capture] of issues) {
    const [repo, number] = [key.slice(0, key.indexOf("#")), key.slice(key.indexOf("#") + 1)];
    const res = await fetch(`${base}/repos/${repo}/issues/${number}`, { headers: { Authorization: `Bearer ${VALID_TOKEN}` } });
    if (!res.ok) continue;
    const served = await res.json();
    findings.checked += 1;
    if (served.body !== capture.body || served.title !== capture.title) findings.issues_identical = false;
  }
  for (const [key, capture] of comments) {
    const [repo, number] = [key.slice(0, key.indexOf("#")), key.slice(key.indexOf("#") + 1)];
    const res = await fetch(`${base}/repos/${repo}/issues/${number}/comments`, { headers: { Authorization: `Bearer ${VALID_TOKEN}` } });
    if (!res.ok) continue;
    const served = await res.json();
    findings.checked += 1;
    if (JSON.stringify(served) !== JSON.stringify(capture)) findings.comments_identical = false;
  }
  record(
    "check9-mock-fidelity-default-mode",
    findings.no_token_status === 401 && findings.bad_token_status === 401 && findings.issues_identical && findings.comments_identical && findings.checked > 0,
    findings,
  );
  return findings;
}

async function browserFlow({ url, afterCheck, scenario }) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 625 } });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator("#compose").fill(EXAMPLE_COMPOSE);
  await page.locator(".primary-button").click();
  await page.waitForSelector(".report-shell");
  const before = await afterCheck(page, true);
  await page.locator("#github-token").fill(VALID_TOKEN);
  await page.locator(".token-row .secondary-button").click();
  await page.waitForFunction(() => /live, checked/.test(document.body.innerText) || /did not/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(400);
  const after = await afterCheck(page, false);
  await page.screenshot({ path: path.join(OUT, `${scenario}.png`), fullPage: false });
  await browser.close();
  return { before, after };
}

// ---------------------------------------------------------------- 1+2: loopback mock
const mockDefault = spawnNode(["app/scripts/mock-github.mjs", "--port", "4199"], ROOT);
children.push(mockDefault);
await waitFor("http://127.0.0.1:4199/rate_limit");
const fidelity = await checkFidelity("http://127.0.0.1:4199");

const appLive = spawnNode(["server/index.mjs"], path.resolve("app"), {
  NODE_ENV: "production",
  PORT: "5180",
  GITHUB_API_BASE: "http://127.0.0.1:4199",
});
children.push(appLive);
await waitFor("http://127.0.0.1:5180/api/health");

const readLabels = async (page) =>
  page.evaluate(() => ({
    dataLabel: document.querySelector(".data-label")?.textContent || "",
    dropCounter: document.querySelector(".drop-counter")?.textContent || "",
    emptyNote: document.querySelector(".empty-note")?.textContent || "",
    bodyHasCachedWording: /cached as of/.test(document.body.innerText),
    bodyHasLiveWording: /live, checked/.test(document.body.innerText),
    cards: [...document.querySelectorAll(".service-card")].map((c) => ({
      service: c.querySelector("h2")?.textContent,
      quotes: c.querySelectorAll(".quote-text").length,
      message: (c.querySelector(".row-message")?.textContent || "").trim(),
    })),
  }));

const liveRun = await browserFlow({
  url: "http://127.0.0.1:5180",
  scenario: "live-relabel",
  afterCheck: readLabels,
});
const liveOk =
  /^live, checked \d{2}:\d{2} UTC$/.test(liveRun.after.dataLabel.trim()) &&
  !liveRun.after.bodyHasCachedWording &&
  liveRun.after.bodyHasLiveWording &&
  liveRun.after.cards.reduce((n, c) => n + c.quotes, 0) === liveRun.before.cards.reduce((n, c) => n + c.quotes, 0) &&
  liveRun.after.cards.length === liveRun.before.cards.length;
record("check7-live-relabel-loopback-mock", liveOk, liveRun);
record(
  "check7-quotes-still-match-after-live",
  liveRun.after.cards.reduce((n, c) => n + c.quotes, 0) === 3,
  { quotes: liveRun.after.cards.reduce((n, c) => n + c.quotes, 0) },
);

fs.writeFileSync(
  path.join(OUT, "live-relabel.json"),
  `${JSON.stringify(
    {
      tested_at: new Date().toISOString(),
      method: "loopback GitHub-compatible mock (app/scripts/mock-github.mjs, default mode) serving only real captured payloads from evidence/fixtures-raw/; valid token relabel verified end to end in a real browser. NOT tested against real GitHub with a valid token — no credentials in this environment.",
      app_port: 5180,
      mock_port: 4199,
      mock_fidelity: fidelity,
      live_run: liveRun,
      pass: liveOk,
    },
    null,
    2,
  )}\n`,
);

// Empty-state live note (same mock, uncached services only)
{
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 625 } });
  await page.goto("http://127.0.0.1:5180", { waitUntil: "networkidle" });
  await page.locator("#compose").fill("services:\n  nginx:\n    image: nginx:1.27\n  redis:\n    image: redis:7.2\n");
  await page.locator(".primary-button").click();
  await page.waitForSelector(".report-shell");
  await page.locator("#github-token").fill(VALID_TOKEN);
  await page.locator(".token-row .secondary-button").click();
  await page.waitForTimeout(1200);
  const note = await page.evaluate(() => ({
    emptyNote: document.querySelector(".empty-note")?.textContent || "",
    dataLabel: document.querySelector(".data-label")?.textContent || "",
    bodyHasCachedWording: /cached as of|saved data fetched/.test(document.querySelector(".report-shell")?.innerText || ""),
  }));
  record("check7-live-empty-state-note", /^Results are live, checked \d{2}:\d{2} UTC\./.test(note.emptyNote.trim()) && !note.bodyHasCachedWording, note);
  const relabel = JSON.parse(fs.readFileSync(path.join(OUT, "live-relabel.json"), "utf8"));
  relabel.empty_state = note;
  fs.writeFileSync(path.join(OUT, "live-relabel.json"), `${JSON.stringify(relabel, null, 2)}\n`);
  await browser.close();
}

// ---------------------------------------------------------------- altered-comment mode (edge 3)
const mockAltered = spawnNode(["app/scripts/mock-github.mjs", "--port", "4200", "--alter-comment"], ROOT);
children.push(mockAltered);
await waitFor("http://127.0.0.1:4200/rate_limit");
const appAltered = spawnNode(["server/index.mjs"], path.resolve("app"), {
  NODE_ENV: "production",
  PORT: "5181",
  GITHUB_API_BASE: "http://127.0.0.1:4200",
});
children.push(appAltered);
await waitFor("http://127.0.0.1:5181/api/health");

const alteredRun = await browserFlow({
  url: "http://127.0.0.1:5181",
  scenario: "altered-comment",
  afterCheck: readLabels,
});
const alteredOk =
  /^live, checked \d{2}:\d{2} UTC$/.test(alteredRun.after.dataLabel.trim()) &&
  /Claims dropped by the quote check: 1/.test(alteredRun.after.dropCounter) &&
  /Claims dropped by the quote check: 0/.test(alteredRun.before.dropCounter) &&
  alteredRun.after.cards.some((c) => c.service === "gitea" && c.quotes > 0) &&
  alteredRun.after.cards.some(
    (c) =>
      c.service === "jellyfin" &&
      c.quotes === 0 &&
      c.message === "Dropped by the live quote check — the issue text changed since the saved data.",
  );
record("edge3-altered-comment-dropped-and-counted", alteredOk, alteredRun);

fs.writeFileSync(
  path.join(OUT, "altered-comment.json"),
  `${JSON.stringify(
    {
      tested_at: new Date().toISOString(),
      method: "same loopback mock started with --alter-comment (the one sanctioned deviation: one captured comment body altered), valid token, live re-check in a real browser",
      app_port: 5181,
      mock_port: 4200,
      run: alteredRun,
      pass: alteredOk,
    },
    null,
    2,
  )}\n`,
);

// ---------------------------------------------------------------- real GitHub 401 (check 8)
const appReal = spawnNode(["server/index.mjs"], path.resolve("app"), {
  NODE_ENV: "production",
  PORT: "5182",
});
children.push(appReal);
await waitFor("http://127.0.0.1:5182/api/health");

const realRun = await browserFlow({
  url: "http://127.0.0.1:5182",
  scenario: "real-github-401",
  afterCheck: async (page) =>
    page.evaluate(() => ({
      dataLabel: document.querySelector(".data-label")?.textContent || "",
      tokenMessage: document.querySelector(".token-message")?.textContent || "",
      bodyHasLiveWording: /live, checked/.test(document.body.innerText),
    })),
});
const realOk =
  realRun.after.tokenMessage.includes("GitHub did not accept that token. Showing saved results instead.") &&
  /cached as of 2026-12-02/.test(realRun.after.dataLabel) &&
  !realRun.after.bodyHasLiveWording;
record("check8-real-github-401-keeps-cached-labels", realOk, realRun.after);

fs.writeFileSync(
  path.join(OUT, "real-github-401.json"),
  `${JSON.stringify(
    {
      tested_at: new Date().toISOString(),
      method: "app server with the default GITHUB_API_BASE (https://api.github.com), invalid token submitted in a real browser — the 401 is real GitHub's",
      app_port: 5182,
      run: realRun,
      pass: realOk,
    },
    null,
    2,
  )}\n`,
);

cleanup();
await new Promise((r) => setTimeout(r, 300));
console.log(`\n${failures ? `${failures} FAILING check(s)` : "all checks ok"} — evidence in evidence/live-mock/`);
process.exit(failures ? 1 : 0);
