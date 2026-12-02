// Design review captures: 1366x625 and 390x760, input + report states.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL_ = JSON.parse(fs.readFileSync("project/config.json", "utf8")).live_url;
const OUT = "evidence/eval/slice-r1";

const browser = await chromium.launch();
for (const [label, w, h] of [["1366x625", 1366, 625], ["390x760", 390, 760]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${OUT}/design-input-${label}.png` });
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText));
  await page.screenshot({ path: `${OUT}/design-report-fold-${label}.png` });
  await page.screenshot({ path: `${OUT}/design-report-full-${label}.png`, fullPage: true });
  await ctx.close();
}
await browser.close();
console.log("done");
