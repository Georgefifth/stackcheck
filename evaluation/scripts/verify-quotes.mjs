// Independent quote verification: extract every rendered quote from the live app
// (example stack AND representative stack), then verify each against the raw
// fixture files in evidence/fixtures-raw/ under the matching rule
// (contiguous substring after collapsing whitespace runs).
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
const collect = async (compose) => {
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.fill("#compose", compose);
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText));
  return page.evaluate(() => {
    const quotes = [...document.querySelectorAll(".quote-block")].map((q) => ({
      text: q.querySelector(".quote-text")?.innerText,
      link: q.querySelector(".quote-meta a")?.href,
    }));
    const verdictQuotes = [...document.querySelectorAll(".verdict .mini-quote")].map((q) => ({
      text: q.querySelector("p")?.innerText,
      link: q.querySelector("a")?.href,
      role: q.closest(".verdict") ? (q.previousElementSibling?.innerText || "") : "",
    }));
    const related = [...document.querySelectorAll(".related-line")].map((r) => ({
      text: r.innerText.match(/“(.*)”/)?.[1] || "",
      link: r.querySelector("a")?.href,
    }));
    return { quotes, verdictQuotes, related };
  });
};

const example = await collect("services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n  gitea:\n    image: gitea/gitea:1.25.4\n  nginx:\n    image: nginx:1.27\n  redis:\n    image: redis:7.2\n  postgres:\n    image: postgres:16.4");
const rep = await collect(REPRESENTATIVE);
await browser.close();

const all = [
  ...example.quotes.map((q) => ({ ...q, kind: "quote", from: "example" })),
  ...rep.quotes.map((q) => ({ ...q, kind: "quote", from: "representative" })),
  ...example.verdictQuotes.map((q) => ({ ...q, kind: "verdict", from: "example" })),
  ...rep.verdictQuotes.map((q) => ({ ...q, kind: "verdict", from: "representative" })),
  ...example.related.map((q) => ({ ...q, kind: "related", from: "example" })),
  ...rep.related.map((q) => ({ ...q, kind: "related", from: "representative" })),
];
fs.writeFileSync(`${OUT}/extracted-quotes.json`, JSON.stringify(all, null, 2));

// ---- Raw source loading ----
const RAW = "evidence/fixtures-raw";
const read = (f) => JSON.parse(fs.readFileSync(`${RAW}/${f}`, "utf8"));
const norm = (t) => String(t ?? "").replace(/\s+/g, " ").trim();

const sourcesByIssue = {};
function addSources(issueNum, files) {
  sourcesByIssue[issueNum] = sourcesByIssue[issueNum] || [];
  for (const file of files) {
    let data;
    try { data = read(file); } catch { continue; }
    const items = Array.isArray(data) ? data : data.items || [data];
    for (const it of items) {
      if (it && typeof it === "object") {
        if (it.body) sourcesByIssue[issueNum].push({ text: it.body, where: `${file} body` });
        if (it.title) sourcesByIssue[issueNum].push({ text: it.title, where: `${file} title` });
      }
    }
  }
}
addSources("18584", ["jellyfin-search.json", "jellyfin-18584-comments.json"]);
addSources("138872", ["grafana-search.json"]);
addSources("33194", ["immich-search.json", "immich-33194-comments.json"]);
addSources("7530", ["vaultwarden-search.json"]);
addSources("14747", ["paperless-ngx-search.json", "paperless-14747-comments.json"]);
addSources("14795", ["paperless-ngx-search.json"]);
addSources("37390", ["gitea-37390-issue.json", "gitea-37390-comments.json"]);

const verdicts = [];
for (const q of all) {
  const m = (q.link || "").match(/issues\/(\d+)/);
  const issue = m ? m[1] : null;
  const pool = issue ? sourcesByIssue[issue] || [] : [];
  const found = pool.find((s) => norm(s.text).includes(norm(q.text)));
  verdicts.push({
    from: q.from, kind: q.kind, issue, link: q.link,
    quote: (q.text || "").slice(0, 90),
    verified: !!found,
    where: found ? found.where : null,
  });
}

fs.writeFileSync(`${OUT}/quote-verification.json`, JSON.stringify(verdicts, null, 2));
const failed = verdicts.filter((v) => !v.verified);
console.log(`quotes checked: ${verdicts.length}, verified: ${verdicts.length - failed.length}, FAILED: ${failed.length}`);
for (const f of failed) console.log("NOT FOUND IN RAW:", JSON.stringify(f, null, 2));
