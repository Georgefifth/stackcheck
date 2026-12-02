// Poll probe: click 'Copy the re-pin step' (jellyfin) and sample the button + DOM every 100ms for 3s.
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
const consoleMsgs = [];
page.on("console", (m) => consoleMsgs.push(`${m.type()}: ${m.text()}`));
page.on("pageerror", (e) => consoleMsgs.push(`pageerror: ${e}`));

await page.goto(URL, { waitUntil: "networkidle" });
await page.locator("textarea").first().fill(compose);
await page.getByRole("button", { name: /check this stack/i }).click();
await page.getByText(/Checked 5 services/).first().waitFor({ timeout: 10000 });
await page.waitForTimeout(200);
await page.getByText(/stay on jellyfin\/jellyfin:12\.3/i).first().scrollIntoViewIfNeeded();
await page.waitForTimeout(200);

const jellyRegion = page.getByRole("region", { name: "jellyfin" });
const btn = jellyRegion.getByRole("button", { name: /copy the re-pin step|copied/i });
const btnHandle = await btn.elementHandle();

const samples = [];
await btnHandle.click();
for (let i = 0; i <= 30; i++) {
  const t = (await btnHandle.innerText()).trim();
  samples.push(`${i * 100}ms: ${t}`);
  if (t !== "Copy the re-pin step") break;
  await page.waitForTimeout(100);
}
// keep sampling a bit past the change to see it reset
const flipped = samples[samples.length - 1];
if (flipped.endsWith("Copied")) {
  for (let j = 0; j < 30; j++) {
    await page.waitForTimeout(100);
    const t = (await btnHandle.innerText()).trim();
    if (t !== "Copied") { samples.push(`reset at ${(j + 1) * 100}ms after flip: ${t}`); break; }
  }
}
const clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => "READ_ERR " + String(e)));
fs.writeFileSync(`${OUT}/copy-poll.json`, JSON.stringify({ samples, clipboard: clip, consoleMsgs }, null, 2));
await page.screenshot({ path: `${OUT}/copy-poll-state.png` });
console.log(JSON.stringify({ samples, clipboard: clip.slice(0, 120), consoleMsgs }, null, 2));
await browser.close();
