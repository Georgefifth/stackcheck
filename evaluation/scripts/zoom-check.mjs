// 200% browser zoom proxy: 1366/2 = 683px wide. Report must not overflow or break.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL_ = JSON.parse(fs.readFileSync("project/config.json", "utf8")).live_url;
const OUT = "evidence/eval/slice-r1";
const REPRESENTATIVE = `services:
  grafana:
    image: grafana/grafana:13.1.4
  jellyfin:
    image: jellyfin/jellyfin:12.3
  immich-server:
    image: ghcr.io/immich-app/immich-server:v3.1.0
  vaultwarden:
    image: vaultwarden/server:1.36.0
  paperless-ngx:
    image: ghcr.io/paperless-ngx/paperless-ngx:3.3.0`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 683, height: 640 } });
const page = await ctx.newPage();
await page.goto(URL_, { waitUntil: "networkidle" });
await page.fill("#compose", REPRESENTATIVE);
await page.getByRole("button", { name: "Check this stack" }).click();
await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText));
const out = await page.evaluate(() => ({
  overflowX: document.documentElement.scrollWidth > window.innerWidth,
  scrollW: document.documentElement.scrollWidth,
  summary: document.querySelector(".report-header h1")?.innerText,
  cards: document.querySelectorAll(".service-card").length,
}));
await page.screenshot({ path: `${OUT}/probe-zoom200-683px.png` });
fs.writeFileSync(`${OUT}/probe-zoom200.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out));
console.log(out.overflowX || out.cards !== 5 ? "FAIL" : "OK");
await browser.close();
