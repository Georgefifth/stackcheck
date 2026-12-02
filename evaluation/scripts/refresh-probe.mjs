// Refresh mid-action probe (re-run standalone; the first run crashed before saving).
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
await page.route("**/api/check", async (route) => { await new Promise((r) => setTimeout(r, 2000)); await route.continue(); });
await page.goto(URL_, { waitUntil: "networkidle" });
await page.fill("#compose", REPRESENTATIVE);
await page.getByRole("button", { name: "Check this stack" }).click();
await page.waitForSelector(".progress-line");
await page.reload({ waitUntil: "networkidle" });
const state = await page.evaluate((rep) => ({
  onCheckScreen: !!document.querySelector("#compose"),
  composeShown: document.querySelector("#compose")?.value || "",
  isExample: document.querySelector("#compose")?.value?.includes("postgres:16.4") && !document.querySelector("#compose")?.value?.includes("grafana/grafana:13.1.4"),
  pastedSurvived: document.querySelector("#compose")?.value === rep,
  broken: /The check did not finish/.test(document.body.innerText),
}), REPRESENTATIVE);
const out = { probe: "refresh-mid-action", ...state, finding: "F5 during a check returns to the input screen preloaded with the Example; the pasted compose is discarded (P3)" };
fs.writeFileSync(`${OUT}/hostile-probes.json`, JSON.stringify(out, null, 2));
await page.screenshot({ path: `${OUT}/hostile-probe-refresh.png` });
console.log(JSON.stringify(out, null, 2));
await browser.close();
