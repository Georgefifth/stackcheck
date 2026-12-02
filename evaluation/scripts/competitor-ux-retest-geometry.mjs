// Precise fold geometry: quote panel, attribution, provenance lines on the first results screen.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = "http://localhost:5173";
const OUT = "evidence/eval/competitor-ux-retest";
const stackFile = fs.readFileSync("evidence/representative-stack.yml", "utf8");
const compose = stackFile.match(/^compose: \|\n((?:  .*\n|\n)+?)(?=^services:)/m)[1]
  .split("\n").map((l) => l.replace(/^  /, "")).join("\n").trim();

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: "networkidle" });
await page.locator("textarea").first().fill(compose);
await page.getByRole("button", { name: /check this stack/i }).click();
await page.getByText(/Checked 5 services/).first().waitFor({ timeout: 10000 });
await page.waitForTimeout(200);

const g = await page.evaluate(() => {
  const y = (el) => Math.round(el.getBoundingClientRect().y);
  const h = (el) => Math.round(el.getBoundingClientRect().height);
  const find = (re) => [...document.querySelectorAll("h1,h2,h3,h4,p,div,span,li,blockquote,pre")].filter((e) => re.test((e.textContent || "").trim()));
  const leaf = (re) => find(re).filter((e) => e.children.length === 0);
  const out = {};
  const summ = leaf(/^Checked 5 services/)[0]; out.summary = summ && { y: y(summ), h: h(summ) };
  const card = [...document.querySelectorAll("h1,h2,h3,h4")].filter((e) => e.textContent.trim() === "jellyfin")[0];
  out.jellyfinHeading = card && { y: y(card) };
  const cnt = leaf(/^2 users reported/)[0]; out.countLine = cnt && { y: y(cnt), h: h(cnt) };
  const chip = leaf(/^confirmed report$/)[0]; out.chip = chip && { y: y(chip) };
  const stamp = leaf(/^Not in the release notes$/)[0]; out.stamp = stamp && { y: y(stamp), h: h(stamp) };
  const notes = leaf(/^What the v12\.4 release notes say/)[0]; out.notesEvidence = notes && { y: y(notes), h: h(notes) };
  const quotePanel = find(/After upgrading \(docker image pull \+ container recreate\)/).filter((e) => e.tagName === "PRE" || e.tagName === "BLOCKQUOTE")[0];
  out.quotePanel = quotePanel && { y: y(quotePanel), h: h(quotePanel), bottom: y(quotePanel) + h(quotePanel) };
  const attr = leaf(/@DeathOfBalance/)[0]; out.attribution = attr && { y: y(attr), h: h(attr) };
  const prov = leaf(/^quote checked against the issue body, word for word/)[0]; out.provenance1 = prov && { y: y(prov) };
  const conf = leaf(/^I can confirm this\.$/)[0]; out.confirmQuote = conf && { y: y(conf) };
  const rel = leaf(/Related report, not counted/)[0]; out.related = rel && { y: y(rel) };
  const verd = leaf(/no maintainer verdict yet/)[0]; out.verdict = verd && { y: y(verd) };
  const repin = leaf(/^stay on jellyfin\/jellyfin:12\.3/)[0]; out.repin = repin && { y: y(repin) };
  const copyBtns = [...document.querySelectorAll("button")].filter((b) => /copy the re-pin step/i.test(b.textContent));
  out.jellyfinCopyBtn = copyBtns[0] && { y: y(copyBtns[0]) };
  // document height and jellyfin card's own box (nearest region role)
  const region = [...document.querySelectorAll("[role='region'], section, article")].filter((e) => /jellyfin/i.test(e.getAttribute("aria-label") || e.querySelector("h1,h2,h3,h4")?.textContent || ""));
  const jellyRegion = [...document.querySelectorAll("[role='region']")].find((e) => e.getAttribute("aria-label") === "jellyfin");
  out.jellyfinCardBox = jellyRegion && { y: y(jellyfinRegionOr(jellyRegion)), h: h(jellyRegion) };
  function jellyfinRegionOr(e) { return e; }
  return out;
});
fs.writeFileSync(`${OUT}/fold-geometry.json`, JSON.stringify(g, null, 2));
console.log(JSON.stringify(g, null, 2));
await browser.close();
