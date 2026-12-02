// STACKCHECK slice contract walk — evaluator round 1.
// Covers contracts/slice.md: 7 checks + 11 edge cases, plus hostile-input probes.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL_ = JSON.parse(fs.readFileSync("project/config.json", "utf8")).live_url;
const OUT = "evidence/eval/slice-r1";
fs.mkdirSync(OUT, { recursive: true });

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
const results = [];

async function fresh(passwordPerms = false) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  if (passwordPerms) await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: URL_ });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push(String(e)));
  return { ctx, page, errs };
}

async function record(name, ok, detail = "") {
  results.push({ name, ok, detail: String(detail).slice(0, 400) });
  if (!ok) console.log(`FAIL ${name}: ${detail}`);
}

async function runCheckOn(page, compose) {
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.fill("#compose", compose);
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText), { timeout: 15000 });
}

// ---------- Check 1 + Edge 6: instant demo path ----------
{
  const { ctx, page, errs } = await fresh();
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${OUT}/check1-landing.png` });

  // Edge 6: preloaded, labelled Example
  const preloaded = await page.evaluate(() => ({
    value: document.querySelector("#compose")?.value,
    badge: document.querySelector(".example-badge")?.innerText,
  }));
  await record("edge6-preloaded-example", /image:/.test(preloaded.value || "") && preloaded.badge === "Example", preloaded);

  // Check 1: click, report within 10s, no login/token demanded
  const t0 = Date.now();
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText), { timeout: 15000 });
  const ms = Date.now() - t0;
  const state = await page.evaluate(() => ({
    summary: document.querySelector(".report-header h1")?.innerText,
    cards: document.querySelectorAll(".service-card").length,
    asksToken: /log ?in|sign ?up|create (an )?account|token required|enter your token/i.test(document.body.innerText),
  }));
  await page.screenshot({ path: `${OUT}/check1-report.png`, fullPage: true });
  await record("check1-demo-under-10s", ms < 10000 && state.cards === 5 && state.summary === "Checked 5 services — 2 with reports" && !state.asksToken, { ms, ...state });
  await record("check1-console-clean", errs.length === 0, errs.join("; "));

  // ---------- Check 2: Jellyfin card ----------
  const jf = await page.evaluate(() => {
    const card = [...document.querySelectorAll(".service-card")].find((c) => c.querySelector("h2")?.innerText === "jellyfin");
    if (!card) return null;
    const quotes = [...card.querySelectorAll(".quote-block")].map((q) => ({
      text: q.querySelector(".quote-text")?.innerText,
      link: q.querySelector(".quote-meta a")?.href,
      verified: q.querySelector(".verified-line")?.innerText,
      visible: !!q.offsetParent && q.getBoundingClientRect().height > 0,
    }));
    const stamp = card.querySelector(".stamp");
    const notesSummary = card.querySelector(".notes-details summary");
    const repin = card.querySelector(".repin");
    const related = [...card.querySelectorAll(".related-line")].map((r) => r.innerText);
    const countLabel = card.querySelector(".card-count")?.innerText;
    const verdict = card.querySelector(".verdict")?.innerText;
    const chip = card.querySelector(".service-meta .chip")?.innerText;
    const r = repin?.getBoundingClientRect();
    return {
      countLabel, chip, quotes, stamp: stamp?.innerText, stampVisible: !!stamp?.offsetParent,
      notesSummary: notesSummary?.innerText, repinText: repin?.querySelector(".repin-text")?.innerText,
      repinVisible: !!repin && r.height > 0 && r.width > 0, related, verdict,
    };
  });
  await page.screenshot({ path: `${OUT}/check2-jellyfin.png` });
  if (!jf) await record("check2-jellyfin-card", false, "no jellyfin card");
  else {
    const twoQuotes = jf.quotes.filter((q) => q.link === "https://github.com/jellyfin/jellyfin/issues/18584" && /quote checked against the issue body, word for word/.test(q.verified || "")).length;
    await record("check2-count-2-users", /2 users reported/.test(jf.countLabel || ""), jf.countLabel);
    await record("check2-two-quotes-linked-verified", twoQuotes >= 2, JSON.stringify(jf.quotes));
    await record("check2-quotes-visible-no-expand", jf.quotes.every((q) => q.visible), "");
    await record("check2-stamp", jf.stamp === "Not in the release notes" && jf.stampVisible, jf.stamp);
    await record("check2-notes-evidence-beside", /v12\.4 release notes say \(63 words\)/.test(jf.notesSummary || ""), jf.notesSummary);
    await record("check2-repin-step", jf.repinVisible && /jellyfin\/jellyfin:12\.3/.test(jf.repinText || "") && /\/config\/encoding\.xml/.test(jf.repinText || ""), jf.repinText);
    await record("check2-related-not-counted", jf.related.length >= 1 && jf.related.every((r) => /Related report, not counted/.test(r)) && /2 users reported/.test(jf.countLabel || ""), jf.related[0]?.slice(0, 120));
  }

  // Open the release-notes details (one click away) and verify the 63-word body
  const notes = await page.evaluate(async () => {
    const d = document.querySelector(".notes-details");
    if (!d) return null;
    d.open = true;
    await new Promise((r) => setTimeout(r, 50));
    const body = d.querySelector("pre")?.innerText || "";
    return { body, words: body.trim().split(/\s+/).length };
  });
  await page.screenshot({ path: `${OUT}/check2-notes-open.png` });
  await record("check2-notes-body-63-words", notes && Math.abs(notes.words - 63) <= 2 && /bugfix/i.test(notes.body), notes ? `${notes.words} words | ${notes.body.slice(0, 120)}` : "no details");

  // ---------- Check 5 (Gitea dispute on example stack) ----------
  const gitea = await page.evaluate(() => {
    const card = [...document.querySelectorAll(".service-card")].find((c) => c.querySelector("h2")?.innerText === "gitea");
    if (!card) return null;
    return {
      chip: card.querySelector(".service-meta .chip")?.innerText,
      verdictLine: card.querySelector(".verdict .verdict-line")?.innerText,
      sides: [...card.querySelectorAll(".dispute-side")].map((s) => ({ who: s.querySelector(".dispute-who")?.innerText, quote: s.querySelector(".mini-quote p")?.innerText, link: s.querySelector(".mini-quote a")?.href })),
      repin: card.querySelector(".repin-text")?.innerText,
    };
  });
  await page.screenshot({ path: `${OUT}/check5-gitea.png` });
  await record("check5-gitea-dispute", gitea && gitea.chip === "disputed report" && gitea.verdictLine === "maintainers and reporters disagree here"
    && gitea.sides.length === 2 && gitea.sides[0].who === "Reporters said" && gitea.sides[1].who === "Maintainers said"
    && gitea.sides.every((s) => (s.link || "").includes("github.com/go-gitea/gitea/issues/37390"))
    && /gitea\/gitea:1\.25\.4/.test(gitea.repin || ""), JSON.stringify(gitea));

  // ---------- Check 6: every card has a verdict ----------
  const verdicts = await page.evaluate(() =>
    [...document.querySelectorAll(".service-card")].map((c) => ({
      service: c.querySelector("h2")?.innerText,
      hasVerdict: !!c.querySelector(".verdict"),
      verdictText: c.querySelector(".verdict-line")?.innerText,
    }))
  );
  await record("check6-every-card-verdict", verdicts.length === 5 && verdicts.every((v) => v.hasVerdict && (v.verdictText || "").length > 0), JSON.stringify(verdicts));

  // ---------- Check 7 (cached part) ----------
  const footer = await page.evaluate(() => ({
    dataLabel: document.querySelector(".data-label")?.innerText,
    tokenControl: !!document.querySelector("#github-token"),
    dropCounter: document.querySelector(".drop-counter")?.innerText,
    quoteRule: document.querySelector(".quote-rule")?.innerText,
    liveWording: /live|just checked/i.test(document.body.innerText),
  }));
  await page.screenshot({ path: `${OUT}/check7-cached-footer.png` });
  await record("check7-cached-footer", footer.dataLabel === "cached as of 2026-12-02" && !!footer.tokenControl && !footer.liveWording, JSON.stringify(footer));
  await record("check7-drop-counter-example", footer.dropCounter === "Claims dropped by the quote check: 0", footer.dropCounter);

  // ---------- Check 7: invalid token attempt keeps cached labels ----------
  const netlog = [];
  page.on("response", (r) => { if (r.url().includes("api.github.com")) netlog.push(`${r.status()} ${r.url()}`); });
  await page.fill("#github-token", "ghp_definitelyinvalidtoken1234567890");
  await page.getByRole("button", { name: "Check GitHub now" }).click();
  await page.waitForFunction(() => /GitHub did not accept that token|GitHub could not be reached/.test(document.body.innerText), { timeout: 20000 });
  const afterInvalid = await page.evaluate(() => ({
    message: document.querySelector(".token-message")?.innerText,
    dataLabel: document.querySelector(".data-label")?.innerText,
    summary: document.querySelector(".report-header h1")?.innerText,
    liveWording: /live, checked/i.test(document.body.innerText),
  }));
  await page.screenshot({ path: `${OUT}/check7-invalid-token.png` });
  await record("check7-invalid-token-plain-keeps-cached", !!afterInvalid.message && afterInvalid.dataLabel === "cached as of 2026-12-02" && !afterInvalid.liveWording, JSON.stringify({ afterInvalid, github: netlog }));

  // ---------- Check 7: empty token ----------
  await page.getByRole("button", { name: "Check GitHub now" }).click();
  const emptyTok = await page.evaluate(() => document.querySelector(".token-message")?.innerText);
  await record("check7-empty-token-message", emptyTok === "Add a read-only token first.", emptyTok);

  // ---------- Edge 5: summary counts equal cards ----------
  const counts = await page.evaluate(() => {
    const cards = [...document.querySelectorAll(".service-card")];
    const withFindings = cards.filter((c) => c.classList.contains("service-finding") || c.classList.contains("service-dispute")).length;
    const m = document.querySelector(".report-header h1")?.innerText.match(/Checked (\d+) services? — (\d+) with reports/);
    return { rendered: cards.length, summaryServices: m ? +m[1] : null, summaryWith: m ? +m[2] : null, withFindings };
  });
  await record("edge5-counts-equal-cards", counts.rendered === counts.summaryServices && counts.withFindings === counts.summaryWith, JSON.stringify(counts));

  // ---------- Edge 10: copy re-pin step to clipboard ----------
  const clip = await page.evaluate(async () => {
    const btn = [...document.querySelectorAll(".repin button")].find((b) => /Copy the re-pin step/.test(b.innerText));
    btn?.click();
    await new Promise((r) => setTimeout(r, 300));
    try { return await navigator.clipboard.readText(); } catch (e) { return "CLIPBOARD-ERROR: " + e; }
  });
  const repinText = await page.evaluate(() => document.querySelector(".repin .repin-text")?.innerText);
  await record("edge10-copy-repin-clipboard", clip === repinText, `clipboard="${clip}" expected="${repinText}"`);
  await page.screenshot({ path: `${OUT}/edge10-copy.png` });

  await ctx.close();
}

// ---------- Check 3 + Check 5 + Edge 3: representative stack ----------
{
  const { ctx, page, errs } = await fresh();
  await runCheckOn(page, REPRESENTATIVE);
  await page.screenshot({ path: `${OUT}/edge3-representative-full.png`, fullPage: true });

  const report = await page.evaluate(() => {
    const cards = [...document.querySelectorAll(".service-card")].map((c) => ({
      service: c.querySelector("h2")?.innerText,
      image: c.querySelector(".image-pin")?.innerText,
      status: c.className,
      chip: c.querySelector(".service-meta .chip")?.innerText,
      countLabel: c.querySelector(".card-count")?.innerText,
      message: c.querySelector(".row-message")?.innerText || null,
      repin: c.querySelector(".repin-text")?.innerText || null,
      quotes: [...c.querySelectorAll(".quote-block")].map((q) => ({ text: q.querySelector(".quote-text")?.innerText, link: q.querySelector(".quote-meta a")?.href })),
      verdicts: [...c.querySelectorAll(".verdict")].map((v) => ({ line: v.querySelector(".verdict-line")?.innerText, quotes: [...v.querySelectorAll(".mini-quote p")].map((p) => p.innerText), links: [...v.querySelectorAll(".mini-quote a")].map((a) => a.href) })),
      chips: [...c.querySelectorAll(".chip-warning")].map((ch) => ch.innerText),
    }));
    return {
      summary: document.querySelector(".report-header h1")?.innerText,
      subline: document.querySelector(".report-subline")?.innerText || null,
      dropCounter: document.querySelector(".drop-counter")?.innerText,
      dataLabel: document.querySelector(".data-label")?.innerText,
      cards,
      allQuotes: [...document.querySelectorAll(".quote-block")].map((q) => ({
        text: q.querySelector(".quote-text")?.innerText,
        link: q.querySelector(".quote-meta a")?.href,
        kind: q.querySelector(".quote-kind")?.innerText || null,
      })),
    };
  });
  fs.writeFileSync(`${OUT}/representative-dom.json`, JSON.stringify(report, null, 2));

  const names = report.cards.map((c) => c.service).sort();
  await record("edge3-five-cards", report.cards.length === 5 && JSON.stringify(names) === JSON.stringify(["grafana", "immich-server", "jellyfin", "paperless-ngx", "vaultwarden"]), names);
  await record("edge3-summary-4-confirmed", report.summary === "Checked 5 services — 4 with reports", report.summary);
  await record("edge3-subline-weak-only", /1 more card has only rejected reports/.test(report.subline || ""), report.subline);

  const confirmed = report.cards.filter((c) => /service-finding/.test(c.status));
  const confirmedNames = confirmed.map((c) => c.service).sort();
  await record("edge3-exactly-4-confirmed-cards", confirmed.length === 4 && JSON.stringify(confirmedNames) === JSON.stringify(["grafana", "immich-server", "jellyfin", "vaultwarden"]), confirmedNames);

  // Paperless weak signals (check 5)
  const paperless = report.cards.find((c) => c.service === "paperless-ngx");
  await record("check5-paperless-weak-only", paperless && /service-weak/.test(paperless.status) && paperless.chip === "weak signals only" && paperless.quotes.length === 0
    && paperless.verdicts.length === 2, JSON.stringify(paperless && { status: paperless.status, chip: paperless.chip, verdicts: paperless.verdicts.map((v) => v.line) }));
  await record("check5-14747-verdict", paperless?.verdicts?.some((v) => v.line === "maintainers could not reproduce this and closed it as not a bug"
    && v.quotes.some((q) => /do not reproduce anything/.test(q))), JSON.stringify(paperless?.verdicts));
  await record("check5-14795-verdict", paperless?.verdicts?.some((v) => v.line === "maintainers classified this as a user configuration error"), JSON.stringify(paperless?.verdicts?.map((v) => v.line)));
  await record("check5-weak-chips", paperless?.chips?.length >= 2 && paperless.chips.every((c) => c === "reported once, not confirmed"), paperless?.chips);
  await page.screenshot({ path: `${OUT}/check5-paperless.png` });

  // Re-pin step on every confirmed card (check 3)
  const missingRepin = report.cards.filter((c) => /service-finding|service-dispute/.test(c.status)).filter((c) => !c.repin || !c.repin.includes(c.image));
  await record("check3-repin-per-finding-card", missingRepin.length === 0, JSON.stringify(missingRepin.map((c) => ({ s: c.service, repin: c.repin }))));

  // Expected report surfaces
  const links = report.cards.flatMap((c) => c.quotes.map((q) => q.link));
  const expectLinks = [
    "https://github.com/grafana/grafana/issues/138872",
    "https://github.com/jellyfin/jellyfin/issues/18584",
    "https://github.com/immich-app/immich/issues/33194",
    "https://github.com/dani-garcia/vaultwarden/issues/7530",
  ];
  await record("edge3-expected-reports-surface", expectLinks.every((l) => links.includes(l)), JSON.stringify(links));
  const jfCard = report.cards.find((c) => c.service === "jellyfin");
  await record("edge3-jellyfin-2-users", jfCard && /2 users reported/.test(jfCard.countLabel || ""), jfCard?.countLabel);

  // Check 6 on representative: verdict lines on confirmed cards
  const noVerdict = report.cards.filter((c) => !c.verdicts.length || !c.verdicts.some((v) => (v.line || "").length > 0));
  await record("check6-representative-verdicts", noVerdict.length === 0, JSON.stringify(noVerdict.map((c) => c.service)));
  await record("representative-console-clean", errs.length === 0, errs.join("; "));
  await ctx.close();
}

// ---------- Check 4: seeded corrupted compose in the app ----------
{
  const { ctx, page } = await fresh();
  await runCheckOn(page, "services:\n  grafana:\n    image: grafana/grafana:13.1.4");
  const out = await page.evaluate(() => ({
    summary: document.querySelector(".report-header h1")?.innerText,
    dropCounter: document.querySelector(".drop-counter")?.innerText,
    body: document.body.innerText,
    repin: document.querySelector(".repin-text")?.innerText,
  }));
  await page.screenshot({ path: `${OUT}/check4-seeded-corrupted.png`, fullPage: true });
  await record("check4-real-report-renders", /HTTP 500/.test(out.body) && /Failed to get settings/.test(out.body), out.repin);
  await record("check4-corrupted-claim-absent", !/HTTP 404/.test(out.body) && !/Failed to load config/.test(out.body), "");
  await record("check4-drop-counter-real", out.dropCounter === "Claims dropped by the quote check: 1", out.dropCounter);
  await ctx.close();
}

// ---------- Edge 4: jellyfin 12.5 variant ----------
{
  const { ctx, page } = await fresh();
  await runCheckOn(page, REPRESENTATIVE.replace("jellyfin/jellyfin:12.3", "jellyfin/jellyfin:12.5"));
  const out = await page.evaluate(() => {
    const card = [...document.querySelectorAll(".service-card")].find((c) => c.querySelector("h2")?.innerText === "jellyfin");
    return {
      summary: document.querySelector(".report-header h1")?.innerText,
      status: card?.className,
      message: card?.querySelector(".row-message")?.innerText,
      quoteText: card?.querySelector(".quote-text")?.innerText || null,
      stamp: card?.querySelector(".stamp")?.innerText || null,
    };
  });
  await page.screenshot({ path: `${OUT}/edge4-jellyfin-125.png`, fullPage: true });
  await record("edge4-no-124-findings", out.status === "service-card service-none" && /No reports for this upgrade/.test(out.message || "") && !out.quoteText && !out.stamp, JSON.stringify(out));
  await record("edge4-version-matched-not-repo-wide", /Checked 5 services — 3 with reports/.test(out.summary), out.summary);
  await ctx.close();
}

// ---------- Edge 1: empty and non-compose input ----------
{
  const { ctx, page } = await fresh();
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.fill("#compose", "");
  await page.getByRole("button", { name: "Check this stack" }).click();
  let err = await page.evaluate(() => document.querySelector(".field-error")?.innerText);
  await record("edge1-empty-message", err === "Paste a docker compose file — the part with image: lines", err);

  await page.fill("#compose", "this is just some prose, not yaml");
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => !!document.querySelector(".field-error"), { timeout: 5000 });
  const state = await page.evaluate(() => ({
    error: document.querySelector(".field-error")?.innerText,
    kept: document.querySelector("#compose")?.value,
    ariaInvalid: document.querySelector("#compose")?.getAttribute("aria-invalid"),
  }));
  await page.screenshot({ path: `${OUT}/edge1-bad-input.png` });
  await record("edge1-message-and-kept", state.error === "Paste a docker compose file — the part with image: lines" && state.kept === "this is just some prose, not yaml", JSON.stringify(state));
  await ctx.close();
}

// ---------- Edge 2: mixed fixture + uncached ----------
{
  const { ctx, page } = await fresh();
  await runCheckOn(page, "services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n  nginx:\n    image: nginx:1.27");
  const out = await page.evaluate(() => {
    const jf = [...document.querySelectorAll(".service-card")].find((c) => c.querySelector("h2")?.innerText === "jellyfin");
    const ng = [...document.querySelectorAll(".service-card")].find((c) => c.querySelector("h2")?.innerText === "nginx");
    return {
      summary: document.querySelector(".report-header h1")?.innerText,
      jfStatus: jf?.className, jfStamp: jf?.querySelector(".stamp")?.innerText,
      ngMessage: ng?.querySelector(".row-message")?.innerText,
    };
  });
  await page.screenshot({ path: `${OUT}/edge2-mixed.png`, fullPage: true });
  await record("edge2-mixed", out.ngMessage === "No saved reports for this service yet" && /service-finding/.test(out.jfStatus) && out.jfStamp === "Not in the release notes", JSON.stringify(out));
  await ctx.close();
}

// ---------- Edge 7: all-uncached ----------
{
  const { ctx, page } = await fresh();
  await runCheckOn(page, "services:\n  nginx:\n    image: nginx:1.27\n  redis:\n    image: redis:7.2");
  const out = await page.evaluate(() => ({
    empty: document.querySelector(".empty-state")?.innerText,
    dataLabel: document.querySelector(".data-label")?.innerText,
    findings: document.querySelectorAll(".quote-block, .stamp").length,
    summary: document.querySelector(".report-header h1")?.innerText,
  }));
  await page.screenshot({ path: `${OUT}/edge7-all-uncached.png`, fullPage: true });
  await record("edge7-nothing-reported", /Nothing reported for these versions/.test(out.empty || "") && /Results come from saved data fetched 2026-12-02/.test(out.empty || "") && out.findings === 0, JSON.stringify(out));
  await ctx.close();
}

// ---------- Edge 8: endpoint stopped ----------
{
  const { ctx, page } = await fresh();
  await page.route("**/api/check", (route) => route.abort());
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.fill("#compose", "services:\n  nginx:\n    image: nginx:1.27");
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /The check did not finish/.test(document.body.innerText), { timeout: 8000 });
  const errState = await page.evaluate(() => ({
    h1: document.querySelector("h1")?.innerText,
    lede: document.querySelector(".lede")?.innerText,
    retry: [...document.querySelectorAll("button")].some((b) => /Try again/.test(b.innerText)),
  }));
  await page.screenshot({ path: `${OUT}/edge8-endpoint-stopped.png` });
  await record("edge8-plain-error-retry", errState.h1 === "The check did not finish" && /server may be offline/.test(errState.lede || "") && errState.retry, JSON.stringify(errState));

  // Retry after recovery
  await page.unroute("**/api/check");
  await page.getByRole("button", { name: "Try again" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText), { timeout: 10000 });
  await record("edge8-retry-works", true, "");
  await ctx.close();
}

// ---------- Edge 11: progress line on slow check ----------
{
  const { ctx, page } = await fresh();
  await page.route("**/api/check", async (route) => {
    await new Promise((r) => setTimeout(r, 2600));
    await route.continue();
  });
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.fill("#compose", REPRESENTATIVE);
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForSelector(".progress-line", { timeout: 3000 });
  const samples = [];
  for (let i = 0; i < 3; i++) {
    samples.push(await page.evaluate(() => document.querySelector(".progress-line")?.innerText));
    await page.waitForTimeout(750);
  }
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText), { timeout: 15000 });
  await record("edge11-progress-names-services", samples.filter((s) => /Checking (grafana|jellyfin|immich-server|vaultwarden|paperless-ngx)/.test(s || "")).length >= 2, JSON.stringify(samples));
  await page.screenshot({ path: `${OUT}/edge11-progress.png` });
  await ctx.close();
}

// ---------- Edge 9: 390px mobile ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 } });
  const page = await ctx.newPage();
  await page.goto(URL_, { waitUntil: "networkidle" });
  const input = await page.evaluate(() => {
    const box = document.querySelector("#compose");
    const pill = document.querySelector(".primary-button");
    const rb = box.getBoundingClientRect(), rp = pill.getBoundingClientRect();
    return {
      scrollW: document.documentElement.scrollWidth,
      innerW: window.innerWidth,
      boxW: Math.round(rb.width), pillW: Math.round(rp.width), pillH: Math.round(rp.height),
      boxFullWidth: rb.width >= window.innerWidth - 24,
      pillFullWidth: rp.width >= window.innerWidth - 24,
      ledeSize: getComputedStyle(document.querySelector(".lede")).fontSize,
    };
  });
  await record("edge9-mobile-input", input.scrollW <= 390 && input.boxFullWidth && input.pillFullWidth && input.pillH >= 44, JSON.stringify(input));
  await page.screenshot({ path: `${OUT}/edge9-mobile-input.png` });

  await page.fill("#compose", REPRESENTATIVE);
  await page.getByRole("button", { name: "Check this stack" }).click();
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText), { timeout: 15000 });
  const rep = await page.evaluate(() => {
    const sizes = [...document.querySelectorAll(".quote-text, .card-count, .repin-text, .verdict-line")].map((el) => parseFloat(getComputedStyle(el).fontSize));
    return { scrollW: document.documentElement.scrollWidth, minBody: Math.min(...sizes), overflow: document.documentElement.scrollWidth > window.innerWidth };
  });
  await page.screenshot({ path: `${OUT}/edge9-mobile-report.png`, fullPage: true });
  await record("edge9-mobile-report", rep.scrollW <= 390 && !rep.overflow && rep.minBody >= 16, JSON.stringify(rep));
  await ctx.close();
}

// ---------- Hostile probes ----------
// Double-click submit
{
  const { ctx, page, errs } = await fresh();
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Check this stack" }).click({ clickCount: 2 });
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText), { timeout: 10000 });
  await record("probe-double-click", true, `console: ${errs.join("; ")}`);
  await ctx.close();
}

// Huge compose: 200 services
{
  const { ctx, page, errs } = await fresh();
  const big = "services:\n" + Array.from({ length: 200 }, (_, i) => `  s${i}:\n    image: nginx:1.2${i}`).join("\n");
  const t0 = Date.now();
  await runCheckOn(page, big);
  const out = await page.evaluate(() => ({ cards: document.querySelectorAll(".service-card").length, summary: document.querySelector(".report-header h1")?.innerText }));
  await record("probe-200-services", out.cards === 200 && Date.now() - t0 < 20000, JSON.stringify({ ...out, ms: Date.now() - t0 }));
  await record("probe-200-console", errs.length === 0, errs.join("; ").slice(0, 200));
  await ctx.close();
}

// Untagged image
{
  const { ctx, page } = await fresh();
  await runCheckOn(page, "services:\n  nginx:\n    image: nginx");
  const out = await page.evaluate(() => {
    const card = [...document.querySelectorAll(".service-card")].find((c) => c.querySelector("h2")?.innerText === "nginx");
    return { status: card?.className, message: card?.querySelector(".row-message")?.innerText };
  });
  await record("probe-untagged-image", /service-unpinned/.test(out.status) && /No exact version pinned/.test(out.message || ""), JSON.stringify(out));
  await ctx.close();
}

// Keyboard only: Enter submits, focus visible
{
  const { ctx, page } = await fresh();
  await page.goto(URL_, { waitUntil: "networkidle" });
  await page.focus("#compose");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => /Checked \d+ services?/.test(document.body.innerText), { timeout: 10000 });
  await record("probe-keyboard-enter-submits", true, "");
  // back to check screen, tab focus visibility
  await page.getByRole("button", { name: "Check another stack" }).click();
  const focusInfo = await page.evaluate(() => {
    document.querySelector("#compose").focus();
    const el = document.activeElement;
    const cs = getComputedStyle(el);
    return { outline: cs.outlineStyle, outlineWidth: cs.outlineWidth, boxShadow: cs.boxShadow !== "none" };
  });
  await record("probe-focus-visible", focusInfo.outline !== "none" || parseFloat(focusInfo.outlineWidth) > 0 || focusInfo.boxShadow, JSON.stringify(focusInfo));
  await ctx.close();
}

// Back navigation in-app: Check another stack keeps compose
{
  const { ctx, page } = await fresh();
  await runCheckOn(page, REPRESENTATIVE);
  await page.getByRole("button", { name: "Check another stack" }).click();
  const kept = await page.evaluate(() => document.querySelector("#compose")?.value);
  await record("probe-back-keeps-compose", kept === REPRESENTATIVE, "");
  await ctx.close();
}

fs.writeFileSync(`${OUT}/contract-walk.json`, JSON.stringify(results, null, 2));
const fails = results.filter((r) => !r.ok);
console.log(`\n${results.length} recorded, ${fails.length} failed`);
for (const f of fails) console.log(`FAIL ${f.name}: ${f.detail}`);
await browser.close();
process.exit(0);
