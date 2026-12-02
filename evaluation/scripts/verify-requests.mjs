// verify request counting on a fresh context: does the example click hit /api/check?
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";
const URL = process.env.URL || "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
const page = await ctx.newPage();
const reqs = [];
page.on("request", (r) => reqs.push(r.url()));
await page.goto(URL, { waitUntil: "networkidle" });
const storageBefore = await page.evaluate(() => JSON.stringify(localStorage));
await page.getByRole("button", { name: /check this stack/i }).click();
await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
await page.waitForTimeout(500);
const storageAfter = await page.evaluate(() => Object.keys(localStorage));
console.log(JSON.stringify({ storageBefore, reqs, storageAfter }, null, 2));
await browser.close();
