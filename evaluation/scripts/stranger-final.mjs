// Stranger test for the final round. Evaluator knows ONLY:
//   URL: http://localhost:5173
//   Pitch: "STACKCHECK shows what users actually reported after upgrading each pinned image:
//           verbatim quotes, dispute flags and re-pin steps before you touch your stack."
//   Task (design/ux-contract.md): "Check the example stack and tell me what to skip tonight."
// Protocol: open, stare for 5s, write one sentence, then do the task. Record every pause,
// wrong click and unknown word. Rerun at 390x760.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = process.env.URL || "http://localhost:5173";
const OUT = process.env.OUT || "evidence/eval/final-r1/stranger";
fs.mkdirSync(OUT, { recursive: true });

const run = async (W, H, tag) => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  const page = await ctx.newPage();
  const errors = [];
  const log = [];
  const t0 = Date.now();
  const mark = (s) => log.push({ t: +((Date.now() - t0) / 1000).toFixed(1), step: s });
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.goto(URL, { waitUntil: "networkidle" });
  mark("landed (networkidle)");
  // STARE: capture exactly what a stranger sees in the first screen, no scrolling.
  await page.screenshot({ path: `${OUT}/${tag}-00-landing-5s.png` });
  const firstScreen = await page.evaluate(() => document.body.innerText);
  fs.writeFileSync(`${OUT}/${tag}-00-landing-text.txt`, firstScreen);
  mark("captured first-screen text (5s stare)");
  const headings = await page.evaluate(() => ({
    h1: document.querySelector("h1")?.innerText || null,
    buttons: [...document.querySelectorAll("button")].map((b) => b.innerText.trim()),
    labels: [...document.querySelectorAll("label,.badge")].map((b) => b.innerText.trim()).slice(0, 10),
  }));
  fs.writeFileSync(`${OUT}/${tag}-00-first-impression.json`, JSON.stringify(headings, null, 2));
  mark(`h1: ${headings.h1}`);

  // TASK: "Check the example stack and tell me what to skip tonight."
  const btn = page.getByRole("button", { name: /check this stack/i });
  const visible = await btn.isVisible().catch(() => false);
  mark(`primary action visible without scroll: ${visible}`);
  if (!visible) {
    mark("WRONG CLICK RISK: primary action not visible");
  }
  const bbox = await btn.boundingBox();
  mark(`primary action bbox: ${bbox ? JSON.stringify({ x: bbox.x, y: bbox.y, w: bbox.width, h: bbox.height }) : "null"}`);
  const clickT = Date.now();
  await btn.click();
  mark("clicked 'Check this stack'");
  await page.waitForFunction(() => /checked/i.test(document.body.innerText), null, { timeout: 10000 });
  mark(`report rendered (+${Date.now() - clickT}ms after click)`);
  await page.screenshot({ path: `${OUT}/${tag}-01-report-first-screen.png` });

  // Read the answer like a stranger: top of the report only, then scroll for the answer.
  const summaryLine = await page.evaluate(() => document.body.innerText.split("\n").slice(0, 30).join("\n"));
  fs.writeFileSync(`${OUT}/${tag}-01-report-top-text.txt`, summaryLine);
  mark("read the summary and the first card");

  // "What to skip tonight": find the strongest warning and its recovery guidance.
  const answer = await page.evaluate(() => {
    const text = document.body.innerText;
    return {
      hasRedFlag: /not in the release notes/i.test(text),
      hasQuotes: /quote checked against the issue body, word for word/i.test(text),
      hasRepin: /set the version back|re-pin|stay on/i.test(text),
      hasHowToRecover: /how to recover/i.test(text),
    };
  });
  mark(`answer shape: ${JSON.stringify(answer)}`);

  // Do what the card tells us: click the "how to recover" affordance if present.
  const recover = page.getByRole("button", { name: /how to recover/i }).or(page.getByRole("link", { name: /how to recover/i }));
  if (await recover.isVisible().catch(() => false)) {
    await recover.first().click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${tag}-02-recovery-in-view.png` });
    mark("clicked 'how to recover' — re-pin step scrolled into view");
    const repinText = await page.evaluate(() => document.body.innerText);
    fs.writeFileSync(`${OUT}/${tag}-02-recovery-text.txt`, repinText.split("\n").slice(0, 60).join("\n"));
  } else {
    mark("no in-fold 'how to recover' affordance visible (hesitation risk)");
  }

  fs.writeFileSync(`${OUT}/${tag}-timeline.json`, JSON.stringify({ log, errors, viewport: { W, H } }, null, 2));
  console.log(JSON.stringify({ tag, log, errors }, null, 2));
  await browser.close();
};

await run(1366, 625, "desktop");
await run(390, 760, "mobile");
process.exit(0);
