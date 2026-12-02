// Competitor-UX baseline flows. One clean browser session per product, viewport 1366x625, scale 1.
// Usage: node ux-baseline-flows.mjs <ours|github|landmine|palier> <outDir>
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(
  "/home/yap/Test/Zyrelyx/scripts/browser/package.json"
);
const { chromium } = require("playwright");

const ROOT = "/home/yap/Test/Zyrelyx";
const [product, outDirArg] = process.argv.slice(2);
const outDir = path.resolve(outDirArg);
fs.mkdirSync(outDir, { recursive: true });
const t0 = Date.now();
const actions = [];
const consoleErrors = [];
const failedRequests = [];
const log = (action, detail) =>
  actions.push({
    n: actions.length + 1,
    t_ms: Date.now() - t0,
    action,
    detail,
  });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1366, height: 625 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});
page.on("requestfailed", (req) =>
  failedRequests.push(`${req.method()} ${req.url()} ${req.failure()?.errorText}`)
);
page.on("response", (res) => {
  if (res.status() >= 400)
    failedRequests.push(`${res.status()} ${res.url()}`);
});

function composeBlock() {
  const text = fs.readFileSync(
    path.join(ROOT, "evidence/representative-stack.yml"),
    "utf8"
  );
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l === "compose: |");
  const block = [];
  for (const line of lines.slice(start + 1)) {
    if (line && !line.startsWith("  ")) break;
    block.push(line.replace(/^ {2}/, ""));
  }
  const value = block.join("\n").trim() + "\n";
  if (!value.includes("image:")) throw new Error("compose block extraction failed");
  return value;
}

function save(json) {
  fs.writeFileSync(
    path.join(outDir, `${product}-observations.json`),
    JSON.stringify(json, null, 2)
  );
}

async function settle(ms = 700) {
  await page.waitForTimeout(ms);
}

try {
  if (product === "ours") {
    await page.goto("http://localhost:5173", { waitUntil: "networkidle" });
    log("open http://localhost:5173", "landing page");
    await settle();
    const preloaded = await page.inputValue("#compose");
    await page.screenshot({ path: path.join(outDir, "ours-first.png") });
    log("screenshot first screen", `${preloaded.length} chars preloaded in compose box`);
    await page.click("#compose");
    await page.fill("#compose", composeBlock());
    log("paste representative 5-service compose stack into the compose box", "jellyfin/jellyfin:12.3 among 5 pinned services");
    const clicked = Date.now();
    await page.click("button:has-text('Check this stack')");
    log("click \"Check this stack\"", "submit the stack for checking");
    await page
      .waitForSelector("#service-jellyfin", { timeout: 20000 });
    await page.waitForFunction(
      () => !document.querySelector('[aria-busy="true"]'),
      { timeout: 20000 }
    );
    const resultMs = Date.now() - clicked;
    log("results rendered", `${resultMs} ms after click`);
    const summary = await page.evaluate(() => document.body.innerText);
    const jelly = await page.evaluate(() => {
      const el = document.querySelector("#service-jellyfin");
      return el ? el.closest("section").innerText : null;
    });
    const jellyRect = await page.evaluate(() => {
      const el = document.querySelector("#service-jellyfin");
      const r = el.closest("section").getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, viewport: 625 };
    });
    await page.evaluate(() => {
      document
        .querySelector("#service-jellyfin")
        .closest("section")
        .scrollIntoView({ block: "start" });
      window.scrollBy(0, -12);
    });
    await settle(400);
    await page.screenshot({ path: path.join(outDir, "ours-outcome.png") });
    log("screenshot outcome", "jellyfin card scrolled into view");
    const cardGeom = await page.evaluate(() => {
      const section = document
        .querySelector("#service-jellyfin")
        .closest("section");
      const stamp = section.querySelector(".stamp");
      const repin = section.querySelector(".repin");
      return {
        card_height: Math.round(section.getBoundingClientRect().height),
        stamp_y: Math.round(stamp.getBoundingClientRect().top),
        repin_y: Math.round(repin.getBoundingClientRect().top),
      };
    });
    await page.evaluate(() => {
      const section = document
        .querySelector("#service-jellyfin")
        .closest("section");
      section.querySelector(".stamp").scrollIntoView({ block: "center" });
    });
    await settle(400);
    await page.screenshot({
      path: path.join(outDir, "ours-outcome-repin.png"),
    });
    log("screenshot supplementary outcome", "the 'Not in the release notes' stamp and the re-pin step on the same card");
    save({
      product,
      url: "http://localhost:5173",
      access_date: new Date().toISOString().slice(0, 10),
      result_ms: resultMs,
      preloaded_chars: preloaded.length,
      jellyfin_card_top_before_scroll: jellyRect.top,
      jellyfin_card_geometry: cardGeom,
      summary_text: summary,
      jellyfin_card_text: jelly,
      actions,
      consoleErrors,
      failedRequests,
    });
  } else if (product === "github") {
    await page.goto(
      "https://github.com/jellyfin/jellyfin/releases/tag/v12.4",
      { waitUntil: "domcontentloaded" }
    );
    log("open github.com/jellyfin/jellyfin/releases/tag/v12.4", "the manual ritual: read the release notes before upgrading");
    await page.waitForSelector("h1, .Box", { timeout: 30000 });
    await settle(1500);
    await page.screenshot({ path: path.join(outDir, "github-first.png") });
    log("screenshot first screen", "v12.4 release notes page");
    const notes = await page.evaluate(() => document.body.innerText);
    const notesHit = /hardware|accel|nvenc|encoding\.xml/i.test(notes);
    log("read the v12.4 release notes", `search notes for hardware/acceleration mentions: ${notesHit ? "FOUND" : "no mention in the visible notes text"}`);
    await page.goto("https://github.com/jellyfin/jellyfin/issues", {
      waitUntil: "domcontentloaded",
    });
    log("open github.com/jellyfin/jellyfin/issues", "second half of the ritual: search the issue tracker");
    await settle(1200);
    const searchInput = page.locator("#issues-index-filter-input");
    await searchInput.click();
    log("click the \"Search issues\" box", "the issues list page filter input");
    await searchInput.fill("after upgrading 12.4");
    await page.keyboard.press("Enter");
    log("type \"after upgrading 12.4\" and press Enter", "search the jellyfin issue tracker for user reports after the 12.4 upgrade");
    await page.waitForLoadState("domcontentloaded");
    await settle(2000);
    let searchResults = await page.evaluate(() => document.body.innerText);
    const issueLink = () => page.locator('a[href*="/issues/18584"]').first();
    let foundIssue = false;
    try {
      await issueLink().waitFor({ timeout: 8000 });
      foundIssue = true;
    } catch {
      foundIssue = false;
    }
    let resultsAfterFirstQuery = searchResults;
    if (!foundIssue) {
      log("issue #18584 NOT in the first query results", "first query did not surface the report");
      const retryInput = page.locator("#issues-index-filter-input");
      if (await retryInput.count()) {
        await retryInput.click();
        await retryInput.fill("12.4");
        await page.keyboard.press("Enter");
        log("broaden the search to \"12.4\" and press Enter", "second attempt after the first query missed");
        await page.waitForLoadState("domcontentloaded");
        await settle(2000);
        searchResults = await page.evaluate(() => document.body.innerText);
        try {
          await issueLink().waitFor({ timeout: 8000 });
          foundIssue = true;
        } catch {
          foundIssue = false;
        }
      }
    }
    if (foundIssue) {
      const where = await page.evaluate(() => {
        const a = document.querySelector('a[href*="/issues/18584"]');
        const r = a.getBoundingClientRect();
        return { top: r.top };
      });
      log("issue #18584 appears in the search results", `link visible at y=${Math.round(where.top)}`);
      await issueLink().click();
      log("click issue #18584 in the results", "open the report");
      await page.waitForLoadState("domcontentloaded");
      await settle(2000);
    } else {
      log("issue #18584 still not surfaced by the tried queries", "recorded from the rendered search results");
    }
    await page.screenshot({ path: path.join(outDir, "github-outcome.png") });
    log("screenshot outcome", "state after the manual ritual attempt");
    const issueText = await page.evaluate(() => document.body.innerText);
    const hasConfirm = /I can confirm this\./.test(issueText);
    const fold = await page.evaluate(() => {
      const find = (txt) => {
        const els = Array.from(
          document.querySelectorAll("p, h2, h3, td, div, li")
        ).filter(
          (el) =>
            el.children.length === 0 &&
            el.textContent.trim().slice(0, txt.length) === txt
        );
        return els.length ? Math.round(els[0].getBoundingClientRect().top) : null;
      };
      return {
        confirm_y: find("I can confirm this."),
        workaround_y: find("Workaround"),
      };
    });
    const hasWorkaround = /Workaround/i.test(issueText);
    const hasPreUpgradeRepin =
      /stay on .*(12\.3|jellyfin:12\.3)|back ?up .*encoding\.xml/i.test(
        issueText
      );
    const hasCountSynthesis = /\d+\s+users reported/i.test(issueText);
    const hasNotesOmissionFlag = /not (mentioned |in) the release notes/i.test(
      issueText
    );
    log(
      "read the issue page",
      `first screen (625px) shows the title and report body; "I can confirm this." at y=${fold.confirm_y}, "Workaround" at y=${fold.workaround_y}; a pre-upgrade re-pin/back-up step: ${hasPreUpgradeRepin}; a "N users reported" synthesis: ${hasCountSynthesis}; a release-notes-omission flag: ${hasNotesOmissionFlag}`
    );
    save({
      product,
      url: "https://github.com/jellyfin/jellyfin/releases/tag/v12.4",
      access_date: new Date().toISOString().slice(0, 10),
      notes_mention_hardware_accel: notesHit,
      first_query: "after upgrading 12.4",
      first_query_found_issue: resultsAfterFirstQuery.includes("/issues/18584") || resultsAfterFirstQuery.includes("#18584"),
      issue_18584_found_in_search: foundIssue,
      confirm_comment_visible_on_issue_page: hasConfirm,
      confirm_comment_y: fold.confirm_y,
      workaround_section_y: fold.workaround_y,
      workaround_present: hasWorkaround,
      pre_upgrade_repin_step_present: hasPreUpgradeRepin,
      count_synthesis_present: hasCountSynthesis,
      notes_omission_flag_present: hasNotesOmissionFlag,
      search_results_text: searchResults.slice(0, 3000),
      issue_page_text: issueText.slice(0, 6000),
      actions,
      consoleErrors,
      failedRequests,
    });
  } else if (product === "landmine") {
    await page.goto("https://landmine.tech/", { waitUntil: "domcontentloaded" });
    log("open https://landmine.tech/", "look for a browser-usable version of landmine");
    await settle(1500);
    await page.screenshot({ path: path.join(outDir, "landmine-first.png") });
    log("screenshot first screen", "landmine.tech landing page");
    const bodyText = await page.evaluate(() => document.body.innerText);
    const widget = page
      .locator('input[type="text"], input:not([type])')
      .last();
    const hasWidget = await widget.count();
    let widgetAttempt = "no text input found on the landing page";
    if (hasWidget) {
      await widget.click();
      await widget.fill("jellyfin/jellyfin:12.3");
      log("type \"jellyfin/jellyfin:12.3\" into the \"Package and exact version\" lookup", "attempt the task with the only browser input available");
      await page.keyboard.press("Enter");
      log("press Enter", "submit the lookup");
      await settle(2500);
      widgetAttempt = await page.evaluate(() => document.body.innerText.slice(0, 4000));
    } else {
      log("no lookup input found", widgetAttempt);
    }
    await page.screenshot({ path: path.join(outDir, "landmine-outcome.png") });
    log("screenshot outcome", "state after the browser attempt");
    save({
      product,
      url: "https://landmine.tech/",
      access_date: new Date().toISOString().slice(0, 10),
      landing_text: bodyText.slice(0, 4000),
      widget_attempt_result: widgetAttempt,
      actions,
      consoleErrors,
      failedRequests,
    });
  } else if (product === "palier") {
    await page.goto("https://github.com/kOlapsis/palier", {
      waitUntil: "domcontentloaded",
    });
    log("open https://github.com/kOlapsis/palier", "look for a browser-usable or hosted version of palier");
    await settle(1800);
    await page.screenshot({ path: path.join(outDir, "palier-first.png") });
    log("screenshot first screen", "palier repository README");
    const readme = await page.evaluate(() => document.body.innerText);
    const hosted = /hosted demo|try it in the browser|web app at|\.app\b|sign in|log in/i.test(
      readme
    );
    const needsInstall = /one go binary|docker socket|go install|docker run|binary/i.test(
      readme
    );
    log("scan the README for a hosted/browser version", `needs install: ${needsInstall}; hosted/web mention: ${hosted}`);
    await page.evaluate(() => {
      const el = Array.from(document.querySelectorAll("article")).pop();
      if (el) el.scrollIntoView({ block: "start" });
    });
    await settle(600);
    await page.screenshot({ path: path.join(outDir, "palier-outcome.png") });
    log("screenshot outcome", "what the browser session can reach: docs and install instructions, not the product");
    save({
      product,
      url: "https://github.com/kOlapsis/palier",
      access_date: new Date().toISOString().slice(0, 10),
      readme_needs_install: needsInstall,
      hosted_browser_version_found: hosted,
      readme_text: readme.slice(0, 5000),
      actions,
      consoleErrors,
      failedRequests,
    });
  } else {
    throw new Error(`unknown product ${product}`);
  }
} catch (error) {
  await page
    .screenshot({ path: path.join(outDir, `${product}-error.png`) })
    .catch(() => {});
  save({
    product,
    error: String(error),
    actions,
    consoleErrors,
    failedRequests,
  });
  process.exitCode = 1;
} finally {
  await browser.close();
}
console.log(`${product}: ${actions.length} actions, saved to ${outDir}`);
