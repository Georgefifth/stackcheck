import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto("http://localhost:5173", { waitUntil: "networkidle" });
const info = await page.evaluate(() => {
  const ta = document.querySelector("#compose");
  const cs = getComputedStyle(ta);
  return {
    lines: ta.value.split("\n").length,
    clientH: ta.clientHeight,
    lineHeight: parseFloat(cs.lineHeight),
    visibleLines: Math.floor(ta.clientHeight / parseFloat(cs.lineHeight)),
    scrollable: ta.scrollHeight > ta.clientHeight,
    hiddenLines: ta.value.split("\n").length - Math.floor(ta.clientHeight / parseFloat(cs.lineHeight)),
    lastLine: ta.value.split("\n").pop(),
  };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
