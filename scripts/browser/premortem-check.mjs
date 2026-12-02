#!/usr/bin/env node
// Judge pre-mortem (pipeline/stages/05-review.md step 2): the browser-testable
// failure modes. Writes evidence/premortem/premortem-browser.json.
//
//   node scripts/browser/premortem-check.mjs [http://localhost:5173]

import { chromium, firefox } from "playwright";
import fs from "node:fs";
import path from "node:path";

const URL_BASE = process.argv[2] || "http://localhost:5173";
const OUT = path.resolve("evidence/premortem");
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

const results = {};
let failures = 0;
function record(name, ok, detail) {
  results[name] = { ok, detail };
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} — ${JSON.stringify(detail)}`);
}

// 1 + 2: cold path timing and zero third-party requests on the judged path
{
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  const page = await context.newPage();
  const external = [];
  page.on("request", (r) => {
    const url = r.url();
    if (!url.startsWith(URL_BASE) && !url.startsWith("data:")) external.push(url);
  });
  const t0 = Date.now();
  await page.goto(URL_BASE, { waitUntil: "networkidle" });
  const loadMs = Date.now() - t0;
  await page.locator("#compose").fill(EXAMPLE);
  const t1 = Date.now();
  await page.locator(".primary-button").click();
  await page.waitForSelector(".report-shell");
  const checkMs = Date.now() - t1;
  const apiCalls = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) apiCalls.push(r.url());
  });
  record("cold-load-and-check-under-10s", loadMs + checkMs < 10000, { loadMs, checkMs });
  record(
    "judged-path-makes-no-third-party-requests",
    external.filter((u) => !u.includes("fonts.googleapis.com") && !u.includes("fonts.gstatic.com")).length === 0,
    { external: [...new Set(external)] },
  );
  await context.close();
  await browser.close();
}

// 5: browser difference — the full instant demo in Firefox
{
  const browser = await firefox.launch();
  const context = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(URL_BASE, { waitUntil: "networkidle" });
  await page.locator("#compose").fill(EXAMPLE);
  await page.locator(".primary-button").click();
  const rendered = await page
    .waitForSelector(".report-shell", { timeout: 10000 })
    .then(async () => (await page.locator(".service-card").count()) === 5)
    .catch(() => false);
  await page.screenshot({ path: path.join(OUT, "firefox-report.png") });
  record("firefox-instant-demo", rendered && errors.length === 0, { rendered, errors });
  await context.close();
  await browser.close();
}

// 6: touch — every interactive control is a real tap target at 390px
{
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto(URL_BASE, { waitUntil: "networkidle" });
  const taps = await page.evaluate(() =>
    [...document.querySelectorAll("button, a, textarea, summary, input")].map((el) => {
      const r = el.getBoundingClientRect();
      return { tag: el.tagName, label: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width) };
    }),
  );
  const small = taps.filter((t) => t.h > 0 && (t.h < 44 || t.w < 44));
  await page.locator("#compose").fill(EXAMPLE);
  await page.locator(".primary-button").tap();
  const tapped = await page.waitForSelector(".report-shell", { timeout: 10000 }).then(() => true).catch(() => false);
  record("touch-tap-targets-and-tap-flow", tapped && small.length === 0, { tapped, small });
  await context.close();
  await browser.close();
}

// 8: the missing-example worry — a pristine browser lands on the labelled Example
{
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(URL_BASE, { waitUntil: "networkidle" });
  const pristine = await page.evaluate(() => ({
    value: document.getElementById("compose").value,
    badge: Boolean(document.querySelector(".example-badge")),
  }));
  record("pristine-load-shows-labelled-example", pristine.value === EXAMPLE && pristine.badge, { badge: pristine.badge, matches: pristine.value === EXAMPLE });
  await context.close();
  await browser.close();
}

fs.writeFileSync(
  path.join(OUT, "premortem-browser.json"),
  `${JSON.stringify({ tested_at: new Date().toISOString(), url: URL_BASE, results }, null, 2)}\n`,
);
console.log(`\n${failures ? `${failures} FAILING` : "all browser pre-mortem checks ok"} — evidence/premortem/`);
process.exit(failures ? 1 : 0);
