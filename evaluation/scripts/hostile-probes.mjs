// Final hostile probes: refresh mid-action, oversized input, slow-network cached check.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL_ = JSON.parse(fs.readFileSync("project/config.json", "utf8")).live_url;
const OUT = "evidence/eval/slice-r1";
const results = [];
const record = (n, ok, d = "") => { results.push({ n, ok, d: String(d).slice(0, 300) }); if (!ok) console.log(`FAIL ${n}: ${d}`); };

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

// 1) Refresh mid-action (during a slowed check)
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  await page.route("**/api/check", async (route) => { await new Promise((r) => setTimeout(r, 2000)); await route.continue(); });
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.fill("#compose", REPRESENTATIVE);
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForSelector(".progress-line");
  await page.reload({ waitUntil: "networkidle" });
  const state = await page.evaluate(() => ({
    onCheckScreen: !!document.querySelector("#compose"),
    composeKept: document.querySelector("#compose")?.value || "",
    broken: /The check did not finish/.test(document.body.innerText),
  }));
  record("probe-refresh-mid-action", state.onCheckScreen && !state.broken && state.composeKept === REPRESENTATIVE, JSON.stringify({ kept: state.composeKept.slice(0, 40), broken: state.broken }));
  await ctx.close();
}

// 2) Oversized input (> express 1mb json limit)
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  const huge = "services:\n" + Array.from({ length: 4000 }, (_, i) => `  s${i}:\n    image: nginx:1.27`).join("\n");
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.fill("#compose", huge);
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?|The check did not finish/.test(document.body.innerText), { timeout: 15000 });
  const state = await page.evaluate(() => ({
    error: /The check did not finish/.test(document.body.innerText),
    lede: document.querySelector(".lede")?.innerText,
    retry: [...document.querySelectorAll("button")].some((b) => /Try again/.test(b.innerText)),
    summary: document.querySelector(".report-header h1")?.innerText,
    keptLength: document.querySelector("#compose") ? document.querySelector("#compose").value.length : 0,
  }));
  await page.screenshot({ path: `${OUT}/probe-oversized.png` });
  // Either a report (if under limit) or the plain error with retry is acceptable; a crash or blank is not.
  record("probe-oversized-plain-handling", (state.error && state.retry && state.lede) || /Checked/.test(state.summary || ""), JSON.stringify(state));
  record("probe-oversized-no-pageerror", errs.length === 0, errs.join(";").slice(0, 150));
  await ctx.close();
}

// 3) Slow network on the app itself (cached path must still complete)
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  const client = await ctx.newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 100 * 1024, uploadThroughput: 100 * 1024 });
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.fill("#compose", REPRESENTATIVE);
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText), { timeout: 30000 });
  const summary = await page.evaluate(() => document.querySelector(".report-header h1")?.innerText);
  record("probe-slow-network-completes", summary === "Checked 5 services — 4 with reports", summary);
  await ctx.close();
}

fs.writeFileSync(`${OUT}/hostile-probes.json`, JSON.stringify(results, null, 2));
console.log(`\n${results.length} probes, ${results.filter((r) => !r.ok).length} failed`);
await browser.close();
