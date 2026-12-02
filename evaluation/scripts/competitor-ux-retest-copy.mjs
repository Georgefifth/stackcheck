// Focused check: does 'Copy the re-pin step' actually copy? (baseline claimed copyable; my replay saw no toast)
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = "http://localhost:5173";
const OUT = "evidence/eval/competitor-ux-retest";
const stackFile = fs.readFileSync("evidence/representative-stack.yml", "utf8");
const compose = stackFile.match(/^compose: \|\n((?:  .*\n|\n)+?)(?=^services:)/m)[1]
  .split("\n").map((l) => l.replace(/^  /, "")).join("\n").trim();

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 }, deviceScaleFactor: 1, permissions: ["clipboard-read", "clipboard-write"] });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto(URL, { waitUntil: "networkidle" });
await page.locator("textarea").first().fill(compose);
await page.getByRole("button", { name: /check this stack/i }).click();
await page.getByText(/Checked 5 services/).first().waitFor({ timeout: 10000 });
await page.waitForTimeout(150);

const repin = page.getByText(/stay on jellyfin\/jellyfin:12\.3/i).first();
await repin.scrollIntoViewIfNeeded();
await page.waitForTimeout(100);

const jellyRegion = page.getByRole("region", { name: "jellyfin" });
const btn = jellyRegion.getByRole("button", { name: /copy the re-pin step/i });
const before = await btn.innerText();
await btn.click();
await page.waitForTimeout(250);
const after = await btn.innerText();
const clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => "READ_ERR: " + String(e)));
const bodyAfter = await page.locator("body").innerText();
const toastLine = bodyAfter.split("\n").filter((l) => /copied|copied to clipboard/i.test(l));

fs.writeFileSync(`${OUT}/copy-check.json`, JSON.stringify({ before, after, clipboard: clip, toastLine, consoleErrors: errors }, null, 2));
console.log(JSON.stringify({ before, after, clipboard: clip, toastLine, consoleErrors: errors }, null, 2));
await page.screenshot({ path: `${OUT}/copy-after-click.png` });
await browser.close();
