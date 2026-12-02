import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire("/home/yap/Test/Zyrelyx/scripts/browser/package.json");
const { chromium } = require("playwright");
const ROOT = "/home/yap/Test/Zyrelyx";

function composeBlock() {
  const text = fs.readFileSync(path.join(ROOT, "evidence/representative-stack.yml"), "utf8");
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l === "compose: |");
  const block = [];
  for (const line of lines.slice(start + 1)) {
    if (line && !line.startsWith("      ")) break;
    block.push(line.replace(/^ {6}/, ""));
  }
  return block.join("\n").trim() + "\n";
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 625 } });
page.on("response", async (res) => {
  if (res.url().includes("/api") || res.url().includes("check")) {
    console.log("RESPONSE", res.status(), res.url());
    try { console.log((await res.text()).slice(0, 800)); } catch {}
  }
});
page.on("console", (m) => console.log("CONSOLE", m.type(), m.text().slice(0, 300)));
await page.goto("http://localhost:5173", { waitUntil: "networkidle" });
await page.click("#compose");
await page.fill("#compose", composeBlock());
console.log("=== compose value set ===");
await page.click("button:has-text('Check this stack')");
console.log("=== clicked ===");
await page.waitForTimeout(6000);
const txt = await page.evaluate(() => document.body.innerText);
console.log("=== BODY ===");
console.log(txt.slice(0, 2500));
console.log("=== sections ===", await page.evaluate(() => Array.from(document.querySelectorAll("section")).map((s) => s.className).join(", ")));
fs.writeFileSync("/tmp/opencode/debug-ours.png", await page.screenshot());
await browser.close();
