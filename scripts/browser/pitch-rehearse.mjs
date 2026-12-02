#!/usr/bin/env node
// Pitch rehearsal (pipeline/stages/05-review.md step 7): walk project/pitch.md's
// 60-second demo against the real product in a clean session and record step
// timings. Timings feed the stage-6 storyboard.
//
//   node scripts/browser/pitch-rehearse.mjs [http://localhost:5173]

import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const URL_BASE = process.argv[2] || "http://localhost:5173";
const OUT = path.resolve("evidence");
const steps = [];
let t0 = Date.now();
const mark = (name, detail = {}) => {
  steps.push({ at_ms: Date.now() - t0, name, ...detail });
  console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s ${name}`);
};

const SEEDED = fs.readFileSync(path.resolve("evidence/gate-selftest/seeded-corrupted-stack.yml"), "utf8");
const SEEDED_COMPOSE = SEEDED.split("compose: |")[1].split("\nservice:")[0].split("\n").map((l) => l.replace(/^ {2}/, "")).join("\n").trimStart() + "\n";
const REPRESENTATIVE = fs.readFileSync(path.resolve("evidence/representative-stack.yml"), "utf8");
const REP_COMPOSE = REPRESENTATIVE.split("compose: |")[1].split("\nservices:")[0].split("\n").map((l) => l.replace(/^ {2}/, "")).join("\n").trimStart() + "\n";

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1366, height: 625 } });
const page = await context.newPage();
t0 = Date.now();
await page.goto(URL_BASE, { waitUntil: "networkidle" });
mark("landing (heading, lede, labelled example, ink pill)");
await page.locator(".primary-button").click();
await page.waitForSelector(".report-shell");
mark("report (5 cards)", { summary: await page.locator(".report-header h1").textContent() });
mark("jellyfin card first (risk order)", { firstCard: await page.locator(".service-card h2").first().textContent() });
const stamp = await page.locator(".stamp").first().textContent();
mark("not-in-the-release-notes stamp", { stamp });
await page.locator(".notes-details summary").first().click();
mark("63-word release notes opened");
await page.locator(".recovery-link").first().click();
mark("how to recover -> re-pin step in view");
await page.locator(".repin .secondary-button").first().click();
mark("copy the re-pin step", { repin: await page.locator(".repin-text").first().textContent() });

await page.locator(".quiet-button").click();
mark("check another stack");
await page.locator("#compose").fill(SEEDED_COMPOSE);
await page.locator(".primary-button").click();
await page.waitForSelector(".report-shell");
mark("seeded self-test stack (drop counter)", { drop: await page.locator(".drop-counter").textContent() });

await page.locator(".quiet-button").click();
await page.locator("#compose").fill(REP_COMPOSE);
await page.locator(".primary-button").click();
await page.waitForSelector(".report-shell");
mark("representative stack", { summary: await page.locator(".report-header h1").textContent() });
const paperless = await page.evaluate(() => {
  const card = [...document.querySelectorAll(".service-card")].find((c) => c.querySelector("h2")?.textContent === "paperless-ngx");
  return card ? card.innerText.includes("maintainers could not reproduce this and closed it as not a bug") : false;
});
mark("paperless-ngx weak signals (maintainer rejections shown)", { verdictShown: paperless });
await page.screenshot({ path: path.join(OUT, "pitch-rehearsal-end.png"), fullPage: false });

await browser.close();
fs.writeFileSync(
  path.join(OUT, "pitch-rehearsal.json"),
  `${JSON.stringify({ rehearsed_at: new Date().toISOString(), url: URL_BASE, steps }, null, 2)}\n`,
);
console.log(`\nrehearsal complete — evidence/pitch-rehearsal.json`);
