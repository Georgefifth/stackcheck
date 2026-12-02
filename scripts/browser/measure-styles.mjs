// Measure computed styles/colors for the visual-refine defect triage (defect 1: card surface).
// Usage: node scripts/browser/measure-styles.mjs <url>
import { chromium } from "playwright";

const url = process.argv[2];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 625 } });
await page.goto(url, { waitUntil: "networkidle" });
const out = await page.evaluate(() => {
  const card = document.querySelector(".check-card");
  const body = document.body;
  const h1 = document.querySelector("h1");
  const ta = document.querySelector("textarea");
  const btn = document.querySelector(".primary-button");
  const cs = (el) => (el ? getComputedStyle(el) : null);
  const rect = (el) => {
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) };
  };
  return {
    bodyBg: cs(body).backgroundColor,
    cardBg: card ? cs(card).backgroundColor : null,
    cardShadow: card ? cs(card).boxShadow.slice(0, 40) : null,
    cardRect: card ? rect(card) : null,
    h1Size: h1 ? cs(h1).fontSize : null,
    h1Rect: h1 ? rect(h1) : null,
    h1Lines: h1 ? Math.round(h1.getBoundingClientRect().height / parseFloat(cs(h1).lineHeight)) : null,
    ledeSize: cs(document.querySelector(".lede") || body).fontSize,
    taHeight: ta ? rect(ta) : null,
    taWhiteSpace: ta ? cs(ta).whiteSpace : null,
    btnRect: btn ? rect(btn) : null,
    btnRadius: btn ? cs(btn).borderRadius : null,
    tokensLoaded: !!document.documentElement.style.getPropertyValue("--bg-surface") || cs(card).backgroundColor !== "rgba(0, 0, 0, 0)",
  };
});
console.log(JSON.stringify(out, null, 2));
await browser.close();
