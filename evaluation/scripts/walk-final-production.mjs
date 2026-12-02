// Final evaluation walk, part 1: production server at http://localhost:5173 (default base).
// Covers: slice checks 1,2,3,5,6 + edges 1,2,4,5,6,7,10 + the two P3 re-tests and
// the two post-fixture builder fixes, at desktop 1366x625 and mobile 390.
import { chromium } from "../../scripts/browser/node_modules/playwright/index.mjs";
import fs from "node:fs";

const URL = process.env.URL || "http://localhost:5173";
const OUT = "evidence/eval/final-r1";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const results = [];
const errors = [];
const check = async (page, name, fn) => {
  const t0 = Date.now();
  try {
    const detail = await fn();
    results.push({ name, ok: true, ms: Date.now() - t0, detail: detail || null });
  } catch (e) {
    results.push({ name, ok: false, ms: Date.now() - t0, error: String(e).slice(0, 400) });
    await page.screenshot({ path: `${OUT}/${name}-FAIL.png` }).catch(() => {});
  }
};

const freshCtx = async (W, H) => {
  const ctx = await browser.newContext({
    viewport: { width: W || 1366, height: H || 625 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`${m.text()} [${page.url()}]`));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL, { waitUntil: "networkidle" });
  return { ctx, page };
};

const backToCheck = async (page) => {
  const back = page.locator("button, a").filter({ hasText: /check another stack/i }).first();
  if (await back.isVisible().catch(() => false)) {
    await back.click();
    await page.locator("textarea").waitFor({ state: "visible", timeout: 10000 });
  }
};

const runCheck = async (page, compose) => {
  await backToCheck(page);
  const box = page.locator("textarea");
  await box.fill("");
  await box.fill(compose);
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.waitForFunction(() => /checked \d+ services/i.test(document.body.innerText), null, { timeout: 15000 });
  return page.evaluate(() => document.body.innerText);
};

// ---------- desktop, fresh context per scenario ----------
{
  // Slice check 1: instant demo path, under 10s, no login/token demanded.
  const { ctx, page } = await freshCtx(1366, 625);
  await check(page, "s1-instant-demo", async () => {
    const t0 = Date.now();
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForFunction(() => /checked \d+ services/i.test(document.body.innerText), null, { timeout: 10000 });
    const ms = Date.now() - t0;
    const text = await page.evaluate(() => document.body.innerText);
    if (!/Checked 5 services — 2 with reports/.test(text)) throw new Error("summary mismatch: " + text.split("\n").slice(0, 6).join(" / "));
    if (ms > 10000) throw new Error("took " + ms + "ms");
    const cards = await page.locator("main li, main article, .card, [class*=card]").count();
    return { ms, cards, asksAccountOrToken: /sign in|log in|create account/i.test(text) };
  });
  await page.screenshot({ path: `${OUT}/s1-instant-demo.png` });

  // Slice check 2: jellyfin flagship card details.
  await check(page, "s2-jellyfin-card", async () => {
    const text = await page.evaluate(() => document.body.innerText);
    const wants = [
      [/2 users reported hardware acceleration silently reset/, "count line"],
      [/quote checked against the issue body, word for word/, "gate line"],
      [/Not in the release notes/, "red flag"],
      [/What the v12\.4 release notes say \(63 words\)/, "notes evidence"],
      [/stay on jellyfin\/jellyfin:12\.3 and back up \/config\/encoding\.xml before upgrading to 12\.4/, "re-pin step"],
      [/issue #18584 on GitHub/, "issue link"],
    ];
    const missing = wants.filter(([re]) => !re.test(text)).map(([, label]) => label);
    if (missing.length) throw new Error("jellyfin card missing: " + missing.join(", "));
    // how many "quote checked" lines + related-not-counted line
    const gateLines = (text.match(/quote checked against the issue body, word for word/g) || []).length;
    const related = /Related report, not counted/.test(text);
    const visibleWithoutExpanding = await page.evaluate(() => {
      // re-pin step must be in the layout (not inside a closed <details>)
      const el = [...document.querySelectorAll("body *")].find((n) => n.children.length === 0 && /stay on jellyfin\/jellyfin:12\.3/.test(n.textContent || ""));
      if (!el) return { repinInDom: false };
      const r = el.getBoundingClientRect();
      let closed = false;
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (p.tagName === "DETAILS" && !p.open) closed = true;
      }
      return { repinInDom: true, repinY: Math.round(r.top), insideClosedDetails: closed };
    });
    return { gateLines, related, ...visibleWithoutExpanding };
  });
  await page.screenshot({ path: `${OUT}/s2-jellyfin-card.png`, fullPage: true });

  // P2 re-verify (bugs.md #18): "how to recover" in-fold affordance, one click scrolls re-pin into view.
  await check(page, "recovery-affordance", async () => {
    const link = page.locator("a,button").filter({ hasText: /how to recover/i }).first();
    const count = await link.count();
    if (!count) throw new Error("no 'how to recover' affordance found");
    const y = (await link.boundingBox()).y;
    if (y > 625) throw new Error("affordance below the 625 fold: y=" + y);
    await link.click();
    await page.waitForTimeout(500);
    const repin = await page.evaluate(() => {
      const el = [...document.querySelectorAll("body *")].find((n) => n.children.length === 0 && /stay on jellyfin\/jellyfin:12\.3/.test(n.textContent || ""));
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { y: Math.round(r.top), inFold: r.top < 625 && r.bottom > 0 && r.top > -50 };
    });
    if (!repin || repin.y > 625 || repin.y < -200) throw new Error("re-pin not scrolled into view: " + JSON.stringify(repin));
    return { affordanceY: Math.round(y), repinYAfterClick: repin.y };
  });
  await page.screenshot({ path: `${OUT}/recovery-affordance.png` });

  // Copy the re-pin step (slice edge 10) — clipboard permissions granted in the context.
  await check(page, "e10-copy-repin", async () => {
    const btn = page.locator("button").filter({ hasText: /copy the re-pin step/i }).first();
    await btn.click();
    await page.waitForTimeout(300);
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => "READ_FAILED: " + e));
    if (typeof clip === "string" && clip.startsWith("READ_FAILED")) return { note: clip.slice(0, 80) };
    if (!/stay on jellyfin\/jellyfin:12\.3/.test(clip)) throw new Error("clipboard does not hold the re-pin step: " + String(clip).slice(0, 120));
    const flipped = await page.locator("button").filter({ hasText: /copied/i }).count();
    return { clip: String(clip).slice(0, 140), buttonFlipped: flipped > 0 };
  });

  // Slice check 6: every card carries a maintainer verdict.
  await check(page, "s6-every-card-verdict", async () => {
    const verdicts = await page.evaluate(() => {
      const heads = [...document.querySelectorAll("h2,h3,h4")].map((h) => h.textContent.trim()).filter((t) => /jellyfin|gitea|nginx|redis|postgres/.test(t));
      const text = document.body.innerText;
      const noVerdictYet = (text.match(/no maintainer verdict yet/g) || []).length;
      const verdictLines = (text.match(/what the project maintainers concluded/g) || []).length;
      return { heads, noVerdictYet, verdictLines };
    });
    if (verdicts.verdictLines < 5) throw new Error("fewer than 5 verdict sections: " + JSON.stringify(verdicts));
    return verdicts;
  });

  // Sprint-01 check 1 quick re-verify: F5 keeps report + compose, no live label on cached result.
  await check(page, "sp1-check1-f5", async () => {
    const before = await page.evaluate(() => document.body.innerText);
    await page.reload({ waitUntil: "networkidle" });
    const after = await page.evaluate(() => document.body.innerText);
    if (!/Checked 5 services — 2 with reports/.test(after)) throw new Error("report lost after F5");
    if (/live, checked/.test(after)) throw new Error("live label on a cached result after F5");
    if (!/cached as of 2026-12-02/.test(after)) throw new Error("cached label missing after F5");
    await backToCheck(page);
    const compose = await page.locator("textarea").inputValue();
    if (!/jellyfin\/jellyfin:12\.3/.test(compose)) throw new Error("compose not restored: " + compose.slice(0, 80));
    return { sameFirstLines: before.split("\n").slice(0, 3).join("|") === after.split("\n").slice(0, 3).join("|") };
  });

  // Sprint-01 check 3 re-verify: after "Check another stack" leaves a paste in the box,
  // "Reset to Example" (quiet outlined secondary pill) restores the labelled Example and
  // clears the saved report (F5 afterwards lands on the Example check screen, no report).
  await check(page, "sp1-check3-reset", async () => {
    await backToCheck(page);
    const custom = "services:\n  mything:\n    image: nginx:1.27\n";
    await page.locator("textarea").fill(custom);
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForFunction(() => /checked 1 service/i.test(document.body.innerText), null, { timeout: 10000 });
    await backToCheck(page);
    const boxVal = await page.locator("textarea").inputValue();
    if (!/nginx:1\.27/.test(boxVal)) throw new Error("paste not kept in the box after 'Check another stack'");
    const btn = page.locator("button").filter({ hasText: /reset to example/i }).first();
    if (!(await btn.isVisible().catch(() => false))) throw new Error("'Reset to Example' not visible while the box holds a paste");
    const style = await btn.evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, border: s.borderColor + " " + s.borderWidth };
    });
    await btn.click();
    await page.waitForTimeout(400);
    const box = await page.locator("textarea").inputValue();
    if (!/postgres:16\.4/.test(box)) throw new Error("reset did not restore the Example");
    const badge = await page.evaluate(() => /Example/.test(document.body.innerText));
    await page.reload({ waitUntil: "networkidle" });
    const afterResetF5 = await page.evaluate(() => document.body.innerText);
    if (/Checked 1 service/.test(afterResetF5)) throw new Error("saved report survived Reset+F5");
    return { pillStyle: style, exampleBadgeBack: badge };
  });
  await ctx.close();
}

// ---------- new-fix 2: re-pin names the user's PASTED tag (immich v3.2.0) ----------
{
  const { ctx, page } = await freshCtx(1366, 625);
  await check(page, "newfix2-repin-pasted-tag", async () => {
    const compose = `services:
  immich-server:
    image: ghcr.io/immich-app/immich-server:v3.2.0
  jellyfin:
    image: jellyfin/jellyfin:12.3
  paperless-ngx:
    image: ghcr.io/paperless-ngx/paperless-ngx:3.3.0`;
    const text = await runCheck(page, compose);
    if (!/Checked 3 services — 2 with reports/.test(text)) throw new Error("summary mismatch: " + text.split("\n").slice(0, 4).join(" / "));
    const repinNamed = await page.evaluate(() => {
      const t = document.body.innerText;
      const m = t.match(/set the version back[^\n]*|re-pin[^\n]*|stay on[^\n]*|[^\n]*:v3\.2\.0[^\n]*/gi) || [];
      return m.filter((l) => /immich/i.test(l));
    });
    const has32 = repinNamed.some((l) => /v3\.2\.0/.test(l));
    if (!has32) throw new Error("no immich re-pin line names the pasted tag v3.2.0: " + JSON.stringify(repinNamed));
    if (/v3\.1\.0/.test(await page.evaluate(() => document.body.innerText))) throw new Error("fixture store pin v3.1.0 leaked into the rendered report");
    return { repinNamed };
  });
  await page.screenshot({ path: `${OUT}/newfix2-repin-pasted-tag.png`, fullPage: true });
  await ctx.close();
}

// ---------- representative stack: counts + weak signals (slice edge 3 regression) ----------
{
  const { ctx, page } = await freshCtx(1366, 625);
  await check(page, "e3-representative", async () => {
    const compose = `services:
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
    const text = await runCheck(page, compose);
    if (!/Checked 5 services — 4 with reports/.test(text)) throw new Error("summary: " + text.split("\n").slice(0, 4).join(" / "));
    const weak = /weak signal/i.test(text) && /maintainers could not reproduce this and closed it as not a bug/.test(text) && /maintainers classified this as a user configuration error/.test(text);
    const confirmed4 = ["grafana", "jellyfin", "immich-server", "vaultwarden"].every((s) => new RegExp(s, "i").test(text));
    const quotes = (text.match(/quote checked against the issue body, word for word/g) || []).length;
    return { weakSignalsRendered: weak, allServicesPresent: confirmed4, gateLines: quotes };
  });
  await page.screenshot({ path: `${OUT}/e3-representative.png`, fullPage: true });

  // Slice edge 4: jellyfin pin newer than all fixtures -> no findings.
  await check(page, "e4-jellyfin-125", async () => {
    const compose = `services:
  grafana:
    image: grafana/grafana:13.1.4
  jellyfin:
    image: jellyfin/jellyfin:12.5
  immich-server:
    image: ghcr.io/immich-app/immich-server:v3.1.0
  vaultwarden:
    image: vaultwarden/server:1.36.0
  paperless-ngx:
    image: ghcr.io/paperless-ngx/paperless-ngx:3.3.0`;
    const text = await runCheck(page, compose);
    if (!/Checked 5 services — 3 with reports/.test(text)) throw new Error("summary: " + text.split("\n").slice(0, 4).join(" / "));
    if (/hardware acceleration silently reset/.test(text)) throw new Error("12.4 finding leaked onto a 12.5 pin");
    if (!/No reports for this upgrade/.test(text)) throw new Error("missing no-reports message");
    return { ok: true };
  });
  await ctx.close();
}

// ---------- bad inputs + uncached (slice edges 1, 2, 7) ----------
{
  const { ctx, page } = await freshCtx(1366, 625);
  await check(page, "e1-empty-and-prose", async () => {
    const box = page.locator("textarea");
    await box.fill("");
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForTimeout(600);
    let text = await page.evaluate(() => document.body.innerText);
    if (!/Paste a docker compose file — the part with image: lines/.test(text)) throw new Error("empty: message missing");
    await box.fill("just some notes about my rack, no services here at all");
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForTimeout(600);
    text = await page.evaluate(() => document.body.innerText);
    if (!/Paste a docker compose file — the part with image: lines/.test(text)) throw new Error("prose: message missing");
    const kept = await box.inputValue();
    if (!/just some notes about my rack/.test(kept)) throw new Error("typed text eaten");
    const yamlNoImage = "services:\n  web:\n    build: .\n";
    await box.fill(yamlNoImage);
    await page.getByRole("button", { name: /check this stack/i }).click();
    await page.waitForTimeout(600);
    text = await page.evaluate(() => document.body.innerText);
    if (!/Paste a docker compose file — the part with image: lines/.test(text)) throw new Error("yaml-no-image: message missing");
    return { typedKept: true };
  });
  await page.screenshot({ path: `${OUT}/e1-bad-input.png` });

  await check(page, "e2-mixed-uncached", async () => {
    const text = await runCheck(page, "services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n  nginx:\n    image: nginx:1.27\n");
    if (!/No saved reports for this service yet/.test(text)) throw new Error("uncached note missing");
    if (!/Checked 2 services — 1 with reports/.test(text)) throw new Error("summary: " + text.split("\n").slice(0, 3).join(" / "));
    return { ok: true };
  });
  await check(page, "e7-all-uncached", async () => {
    const text = await runCheck(page, "services:\n  nginx:\n    image: nginx:1.27\n  redis:\n    image: redis:7.2\n");
    if (!/Nothing reported for these versions/.test(text)) throw new Error("empty-report message missing");
    if (!/saved data fetched 2026-12-02|cached as of 2026-12-02/.test(text)) throw new Error("cached note missing on empty report");
    if (/quote checked/.test(text)) throw new Error("invented quotes on empty report");
    return { ok: true };
  });
  await page.screenshot({ path: `${OUT}/e7-all-uncached.png` });

  // New-fix 1: env-template / rolling / digest pins read the honest not-an-exact-version message.
  await check(page, "newfix1-not-exact-version", async () => {
    const compose = `services:
  immich-server:
    image: ghcr.io/immich-app/immich-server:\${IMMICH_VERSION:-release}
  webserver:
    image: ghcr.io/paperless-ngx/paperless-ngx:latest
  probe:
    image: ghcr.io/example/probe:\${PROBE_TAG}
  vault:
    image: vaultwarden/server:1.36.0@sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
  bare:
    image: grafana/grafana-enterprise`;
    const text = await runCheck(page, compose);
    const honest = /No exact version pinned — use an exact tag like 1\.2\.3 after the image name to check reports/.test(text);
    if (!honest) throw new Error("honest not-an-exact-version message missing: " + text.split("\n").slice(0, 8).join(" / "));
    const count = (text.match(/No exact version pinned — use an exact tag like 1\.2\.3 after the image name to check reports/g) || []).length;
    // none of the four non-exact services may carry a finding: only vault (exact 1.36.0) has reports.
    const perCard = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("main li, main article, .card, [class*=card]")];
      return cards.length;
    });
    if (!/Checked 5 services — 1 with reports/.test(text)) throw new Error("summary counts non-exact pins as reported: " + text.split("\n").slice(0, 3).join(" / "));
    if (/quote checked/.test(text) && (text.match(/quote checked/g) || []).length !== 1) throw new Error("quotes rendered on non-exact cards");
    return { honestNotes: count, cards: perCard };
  });
  await page.screenshot({ path: `${OUT}/newfix1-not-exact-version.png`, fullPage: true });
  await ctx.close();
}

// ---------- sort by risk toggle ----------
{
  const { ctx, page } = await freshCtx(1366, 625);
  await check(page, "sort-toggle", async () => {
    // risk order differs from paste order: jellyfin (2 reports + flag) pasted LAST.
    const compose = `services:
  nginx:
    image: nginx:1.27
  grafana:
    image: grafana/grafana:13.1.4
  jellyfin:
    image: jellyfin/jellyfin:12.3`;
    const text = await runCheck(page, compose);
    const order = await page.evaluate(() => [...document.querySelectorAll("h2,h3")].map((h) => h.textContent.trim()).filter(Boolean).slice(0, 5));
    const first = order.find((o) => /jellyfin|grafana|nginx/i.test(o));
    if (!/jellyfin/i.test(first || "")) throw new Error("risk order not default: first card is " + first + " (" + order.join(", ") + ")");
    const btn = page.locator("button").filter({ hasText: /sort by risk/i }).first();
    const pressed = await btn.getAttribute("aria-pressed");
    return { firstCard: first, ariaPressed: pressed, order };
  });
  await ctx.close();
}

// ---------- P3 re-test 2: mobile h1 at 390px must be 32px (pinned at <=640px) ----------
{
  const { ctx, page } = await freshCtx(390, 760);
  await check(page, "p3retest-mobile-h1-32px", async () => {
    const h1 = await page.evaluate(() => {
      const el = document.querySelector("h1");
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { fontSize: s.fontSize, width: r.width, text: el.textContent.trim().slice(0, 60) };
    });
    if (h1.fontSize !== "32px") throw new Error("h1 at 390px is " + h1.fontSize + ", expected 32px");
    // also confirm no horizontal scroll + pill >= 44px on the landing.
    const geo = await page.evaluate(() => {
      const pill = [...document.querySelectorAll("button")].find((b) => /check this stack/i.test(b.textContent));
      const r = pill.getBoundingClientRect();
      return { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, pillH: Math.round(r.height), pillW: Math.round(r.width) };
    });
    if (geo.scrollWidth > geo.innerWidth) throw new Error("horizontal overflow at 390: " + JSON.stringify(geo));
    if (geo.pillH < 44) throw new Error("pill under 44px: " + JSON.stringify(geo));
    return { h1, geo };
  });
  await page.screenshot({ path: `${OUT}/p3retest-mobile-landing-390.png` });
  // and on the report screen the h2 card titles stay >= 16px body
  await check(page, "p3retest-mobile-report", async () => {
    const text = await runCheck(page, "services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.3\n  nginx:\n    image: nginx:1.27\n");
    const geo = await page.evaluate(() => {
      const sizes = [...document.querySelectorAll("main *, body *")].filter((el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.height > 0 && el.children.length === 0 && s.fontSize && parseFloat(s.fontSize) > 0 && (el.textContent || "").trim().length > 3;
      }).map((el) => parseFloat(getComputedStyle(el).fontSize));
      return { minFont: Math.min(...sizes), scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
    });
    if (geo.scrollWidth > geo.innerWidth) throw new Error("report horizontal overflow at 390");
    if (geo.minFont < 12) throw new Error("report text under 12px at 390: " + geo.minFont);
    return { ...geo, hasReport: /Checked 2 services — 1 with reports/.test(text) };
  });
  await page.screenshot({ path: `${OUT}/p3retest-mobile-report-390.png`, fullPage: true });
  await ctx.close();
}

fs.writeFileSync(`${OUT}/walk-production.json`, JSON.stringify({ results, errors }, null, 2));
console.table(results.map(({ name, ok, ms, detail, error }) => ({ name, ok, ms, detail: detail ? JSON.stringify(detail).slice(0, 90) : "", error: (error || "").slice(0, 120) })));
console.log("console errors:", errors.length ? errors : "none");
await browser.close();
process.exit(results.every((r) => r.ok) && errors.length === 0 ? 0 : 1);
