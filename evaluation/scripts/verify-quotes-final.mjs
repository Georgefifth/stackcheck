// Final-round quote verification: extract every rendered quote (main quotes, verdict mini-quotes,
// related lines, re-pin steps are prose — not quotes) from BOTH stacks and verify each is a
// contiguous substring of a raw captured source in evidence/fixtures-raw/ after whitespace collapse.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = "http://localhost:5173";
const OUT = "evidence/eval/final-r1";
const EXAMPLE = await page0();
async function page0() {
  return undefined;
}

const browser = await chromium.launch();
const rawTexts = [];
for (const f of fs.readdirSync("evidence/fixtures-raw")) {
  const data = JSON.parse(fs.readFileSync(`evidence/fixtures-raw/${f}`, "utf8"));
  const push = (s) => {
    if (typeof s === "string" && s.trim()) rawTexts.push({ from: f, text: s });
  };
  const walk = (node, keyHint) => {
    if (node == null) return;
    if (typeof node === "string") return push(node);
    if (Array.isArray(node)) return node.forEach((n) => walk(n));
    if (typeof node === "object") {
      for (const [k, v] of Object.entries(node)) walk(v, k);
    }
  };
  walk(data);
}
const collapse = (s) => s.replace(/\s+/g, " ").trim();

const collectFrom = async (compose) => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.locator("textarea").fill(compose);
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForFunction(() => /checked \d+ service/i.test(document.body.innerText));
  const quotes = await page.evaluate(() => {
    const out = [];
    for (const q of document.querySelectorAll(".quote-text")) out.push({ kind: "main", text: q.textContent.trim() });
    for (const q of document.querySelectorAll(".mini-quote p")) out.push({ kind: "verdict", text: q.textContent.trim() });
    for (const q of document.querySelectorAll(".related-line")) {
      const t = q.textContent.replace(/^Related report, not counted:\s*/, "").replace(/“|”/g, "").trim();
      const m = t.match(/^(.+?)\s+comment by @/);
      out.push({ kind: "related", text: (m ? m[1] : t).trim() });
    }
    return out;
  });
  await ctx.close();
  return quotes;
};

const all = [];
for (const q of await collectFrom("services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n  gitea:\n    image: gitea/gitea:1.25.4\n  nginx:\n    image: nginx:1.27\n  redis:\n    image: redis:7.2\n  postgres:\n    image: postgres:16.4\n")) all.push({ stack: "example", ...q });
for (const q of await collectFrom("services:\n  grafana:\n    image: grafana/grafana:13.1.4\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n  immich-server:\n    image: ghcr.io/immich-app/immich-server:v3.1.0\n  vaultwarden:\n    image: vaultwarden/server:1.36.0\n  paperless-ngx:\n    image: ghcr.io/paperless-ngx/paperless-ngx:3.3.0\n")) all.push({ stack: "representative", ...q });

const verdicts = [];
for (const q of all) {
  const norm = collapse(q.text);
  const hit = rawTexts.find((r) => collapse(r.text).includes(norm));
  verdicts.push({ ...q, verbatim: Boolean(hit), source: hit ? hit.from : null });
}
const failures = verdicts.filter((v) => !v.verbatim);
fs.writeFileSync(`${OUT}/quote-verification.json`, JSON.stringify({ total: verdicts.length, failures, verdicts }, null, 2));
console.table(verdicts.map((v) => ({ stack: v.stack, kind: v.kind, verbatim: v.verbatim, source: v.source, text: v.text.slice(0, 60) })));
console.log(`\n${verdicts.length} quotes checked, ${failures.length} failures`);
await browser.close();
process.exit(failures.length === 0 ? 0 : 1);
