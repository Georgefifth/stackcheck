// Slow-network probe: cached path must complete on a throttled connection.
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
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
const page = await ctx.newPage();
const client = await ctx.newCDPSession(page);
await client.send("Network.enable");
await client.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 100 * 1024, uploadThroughput: 100 * 1024 });
await page.goto(URL_, { waitUntil: "load", timeout: 60000 });
await page.fill("#compose", REPRESENTATIVE);
await page.getByRole("button", { name: "Check this stack" }).click();
await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText), { timeout: 60000 });
const summary = await page.evaluate(() => document.querySelector(".report-header h1")?.innerText);
fs.writeFileSync(`${OUT}/hostile-probes-3.json`, JSON.stringify({ slowNetworkSummary: summary, ok: summary === "Checked 5 services — 4 with reports" }, null, 2));
console.log("slow network:", summary, summary === "Checked 5 services — 4 with reports" ? "OK" : "FAIL");
await browser.close();
