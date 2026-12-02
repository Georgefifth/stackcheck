// debug: replicate walk-part2 lines 64-70 exactly and dump `requests`
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
const URL = process.env.URL || "http://localhost:5173";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
const page = await ctx.newPage();
const apiCheckCount = () => requests.filter((r) => String(r.url || r).includes("/api/check")).length;
let requests = [];
page.on("request", (r) => requests.push(r.url));
await page.goto(URL, { waitUntil: "networkidle" });
console.log("after goto, requests =", JSON.stringify(requests));
requests = [];
await page.getByRole("button", { name: /check this stack/i }).click();
await page.waitForFunction(() => /Checked \d+ services/.test(document.body.innerText), null, { timeout: 10000 });
console.log("after report, requests =", JSON.stringify(requests));
console.log("apiCheckCount =", apiCheckCount());
await browser.close();
