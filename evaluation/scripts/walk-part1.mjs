// sprint-01 contract walk: persistence checks 1-3, brand mark 4, fold 5, scroll cue 6, edge 5.
// Run from project root: node evaluation/scripts/walk-persistence.mjs
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = process.env.URL || "http://localhost:5173";
const OUT = process.env.OUT || "evidence/eval/sprint-01-r1";
fs.mkdirSync(OUT, { recursive: true });

const MY_COMPOSE = `services:
  jellyfin:
    image: jellyfin/jellyfin:12.3
  gitea:
    image: gitea/gitea:1.25.4
  nginx:
    image: nginx:1.27`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 625 } });
const page = await ctx.newPage();
const errors = [];
const requests = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
page.on("request", (r) => requests.push({ url: r.url(), at: Date.now() }));

const results = {};
const record = (name, data) => {
  results[name] = data;
  fs.writeFileSync(`${OUT}/walk-persistence.json`, JSON.stringify(results, null, 2));
};

// --- landing measurements (checks 4, 5) ---
await page.goto(URL, { waitUntil: "networkidle" });
await page.screenshot({ path: `${OUT}/check5-landing.png` });

const landing = await page.evaluate(() => {
  const out = {};
  const pill = [...document.querySelectorAll("button")].find((b) => /check this stack/i.test(b.innerText));
  if (pill) {
    const r = pill.getBoundingClientRect();
    const cs = getComputedStyle(pill);
    out.primaryPill = { top: r.top, bottom: r.bottom, height: r.height, bg: cs.backgroundColor, color: cs.color, borderRadius: cs.borderRadius };
  }
  const ta = document.getElementById("compose");
  if (ta) {
    const cs = getComputedStyle(ta);
    const lines = ta.value.split("\n");
    const lineCount = lines.length;
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
    const padTop = parseFloat(cs.paddingTop), padBottom = parseFloat(cs.paddingBottom);
    const borderV = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    const visibleRows = (ta.clientHeight - padTop - padBottom) / lh;
    out.textarea = {
      clientHeight: ta.clientHeight, scrollHeight: ta.scrollHeight, overflowY: cs.overflowY,
      lineHeight: lh, fontSize: cs.fontSize, padTop, padBottom, borderV,
      visibleRowsExact: visibleRows, visibleWholeRows: Math.floor(visibleRows + 1e-6),
      contentLines: lineCount,
      wholeLinesVisible: Math.floor((ta.clientHeight) / lh),
      value: ta.value,
      allVisibleWithoutScroll: ta.scrollHeight <= ta.clientHeight,
      lastLine: lines[lines.length - 1],
    };
  }
  // every pill-ish control on the landing screen with fill/border
  out.pillAudit = [...document.querySelectorAll("button, .example-badge, [role=button]")].map((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      text: (el.innerText || "").slice(0, 40), tag: el.tagName, cls: el.className,
      bg: cs.backgroundColor, border: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`,
      color: cs.color, visible: r.width > 0, h: r.height,
    };
  }).filter((p) => p.visible);
  const brand = document.querySelector("header svg, .brand svg, svg");
  out.brandSvg = brand ? brand.outerHTML.slice(0, 1200) : null;
  const wordmark = [...document.querySelectorAll("*")].find((el) => el.children.length === 0 && /Stackcheck/i.test(el.textContent || ""));
  out.wordmark = wordmark ? { text: wordmark.textContent, cls: wordmark.className } : null;
  const badge = document.querySelector(".example-badge");
  if (badge) {
    const cs = getComputedStyle(badge);
    out.exampleBadge = { text: badge.innerText, bg: cs.backgroundColor, border: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`, color: cs.color, fontSize: cs.fontSize, height: badge.getBoundingClientRect().height };
  }
  return out;
});
record("landing", landing);
console.log(JSON.stringify(landing, null, 2));
await browser.close();
process.exit(0);
