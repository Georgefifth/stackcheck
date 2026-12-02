// Zoom 200% proxy + sort toggle regression.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";
const URL = "http://localhost:5173";
const OUT = "evidence/eval/sprint-01-r1";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(URL, { waitUntil: "networkidle" });
await page.evaluate(() => { document.body.style.zoom = "2"; });
await page.waitForTimeout(400);
const zoom = await page.evaluate(() => ({
  overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth * 2,
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
  pillVisible: [...document.querySelectorAll("button")].some((b) => /check this stack/i.test(b.innerText) && b.getBoundingClientRect().top < 625 / 2),
}));
await page.screenshot({ path: `${OUT}/zoom200-landing.png` });
const out = { zoom200: zoom, errors };

// sort toggle regression
await page.evaluate(() => { document.body.style.zoom = "1"; });
await page.getByRole("button", { name: /check this stack/i }).click();
await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
const firstBefore = await page.evaluate(() => document.querySelector(".card-list > * .service-name, .card-list > * h2, .card-list > *")?.textContent?.slice(0, 20));
await page.getByRole("button", { name: /sort by risk/i }).click();
await page.waitForTimeout(300);
const firstAfter = await page.evaluate(() => document.querySelector(".card-list > * .service-name, .card-list > * h2, .card-list > *")?.textContent?.slice(0, 20));
await page.getByRole("button", { name: /sort by risk/i }).click();
await page.waitForTimeout(300);
const firstBack = await page.evaluate(() => document.querySelector(".card-list > * .service-name, .card-list > * h2, .card-list > *")?.textContent?.slice(0, 20));
out.sortToggle = { firstBefore, firstAfter, firstBack };
fs.writeFileSync(`${OUT}/zoom-sort.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await browser.close();
