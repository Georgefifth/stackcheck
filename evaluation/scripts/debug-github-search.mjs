import { createRequire } from "node:module";
const require = createRequire("/home/yap/Test/Zyrelyx/scripts/browser/package.json");
const { chromium } = require("playwright");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 625 } });
await page.goto("https://github.com/jellyfin/jellyfin/issues", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2500);
const info = await page.evaluate(() => ({
  inputs: Array.from(document.querySelectorAll("input")).map((i) => ({
    name: i.name, id: i.id, type: i.type, placeholder: i.placeholder, cls: i.className.slice(0, 60),
  })),
  buttons: Array.from(document.querySelectorAll("button")).slice(0, 25).map((b) => ({
    text: (b.innerText || "").slice(0, 40), aria: b.getAttribute("aria-label"), id: b.id, cls: b.className.slice(0, 40),
  })),
  bodyStart: document.body.innerText.slice(0, 700),
}));
console.log(JSON.stringify(info, null, 1).slice(0, 3500));
await browser.close();
