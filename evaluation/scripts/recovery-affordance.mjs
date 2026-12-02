// Verify the in-fold "how to recover" affordance: link visible in fold, click scrolls re-pin into view.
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
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
const page = await ctx.newPage();
await page.goto(URL_, { waitUntil: "networkidle" });
await page.fill("#compose", REPRESENTATIVE);
await page.getByRole("button", { name: "Check this stack" }).click();
await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText));

const before = await page.evaluate(() => {
  const link = document.querySelector(".recovery-link");
  const r = link?.getBoundingClientRect();
  return { linkInFold: !!r && r.top < window.innerHeight && r.bottom > 0, linkText: link?.innerText, linkTop: Math.round(r?.top || -1) };
});
await page.click(".recovery-link");
await page.waitForTimeout(700);
const after = await page.evaluate(() => {
  const repin = document.querySelector("#recover-jellyfin");
  const r = repin?.getBoundingClientRect();
  return { repinInFold: !!r && r.top >= 0 && r.top < window.innerHeight, repinTop: Math.round(r?.top || -1), text: repin?.querySelector(".repin-text")?.innerText };
});
await page.screenshot({ path: `${OUT}/pin-recovery-affordance.png` });
const out = { before, after, pass: before.linkInFold && after.repinInFold };
fs.writeFileSync(`${OUT}/recovery-affordance.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out));
await browser.close();
