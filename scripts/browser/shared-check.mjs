// Shared QA task for the stage-3 slice comparison (pipeline/variants/slice-comparison.md step 3).
// Asserts, per candidate: the core outcome (instant example), the reviewed representative
// product-use case (evidence/representative-stack.yml) and an error path (bad input preserved),
// and captures the first/result PNGs at 1366x625 and 390x760 for the review manifest.
// Usage: node scripts/browser/shared-check.mjs <url> <outDir> <representativeYml>
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";

const [url, outDir, repPath] = process.argv.slice(2);
if (!url || !outDir || !repPath) {
  console.error("usage: node shared-check.mjs <url> <outDir> <representativeYml>");
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });
// Extract the manifest's `compose: |` block scalar without a YAML dependency.
const composeOf = (path) => {
  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  const start = lines.findIndex((l) => /^compose:\s*\|\s*$/.test(l));
  if (start < 0) throw new Error(`no 'compose: |' block in ${path}`);
  const body = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i] === "" || /^\s/.test(lines[i])) body.push(lines[i].replace(/^ {2}/, ""));
    else break;
  }
  return body.join("\n");
};
const composeText = composeOf(repPath);
const failures = [];
const ok = (cond, name, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${cond ? "" : " -> " + detail}`);
  if (!cond) failures.push(name);
};

const browser = await chromium.launch();
try {
  // ---------- desktop: first state + instant example (core outcome)
  const desk = await browser.newContext({ viewport: { width: 1366, height: 625 } });
  const page = await desk.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  const deskPill = await page.getByRole("button", { name: /check this stack/i }).boundingBox().catch(() => null);
  ok(!!deskPill && deskPill.y >= 0 && deskPill.y + deskPill.height <= 625,
    "primary pill 'Check this stack' FULLY visible without scrolling (1366x625)",
    deskPill ? `pill spans y=${Math.round(deskPill.y)}..${Math.round(deskPill.y + deskPill.height)} of 625` : "pill not found");
  ok((await page.locator("body").innerText()).includes("Example"), "example stack labelled 'Example'");
  await page.screenshot({ path: `${outDir}/desktop.png` });

  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.getByText(/checked \d+ service/i).first().waitFor({ timeout: 15000 });
  const body = await page.locator("body").innerText();
  ok(/checked 5 services\s*—\s*2 with reports/i.test(body), "example summary reads 'Checked 5 services — 2 with reports'");
  ok(body.includes("2 users reported"), "jellyfin card reads '2 users reported'");
  ok(body.includes("Not in the release notes"), "flag 'Not in the release notes' rendered");
  ok(body.includes("quote checked against the issue body, word for word"), "quote-verification line rendered");
  ok(/12\.3/.test(body) && body.includes("/config/encoding.xml"), "re-pin step names pinned tag and file");
  ok(body.includes("maintainers and reporters disagree here"), "gitea dispute verdict line rendered");
  ok(body.includes("cached as of 2026-12-02"), "cached-as-of label rendered");
  await page.screenshot({ path: `${outDir}/desktop-result.png` });

  // ---------- representative product-use case (user-pasted input, outside the bundled example).
  // Fresh load per case: the contract's flows start from the Check screen, so we never assume the
  // compose box survives a screen transition (harness neutral to the Report layout).
  await page.goto(url, { waitUntil: "networkidle" });
  const box = page.locator("textarea").first();
  await box.fill(composeText);
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.getByText(/checked \d+ service/i).last().waitFor({ timeout: 15000 });
  const rep2 = await page.locator("body").innerText();
  ok(/checked 5 services/i.test(rep2), "representative: 5 service cards rendered");
  ok(rep2.includes("After upgrading from 13.1.4 to 13.3.1"), "representative: grafana #138872 quote rendered");
  ok(rep2.includes("After updating to Immich v3.4.0"), "representative: immich #33194 quote rendered");
  ok(rep2.includes("hangs indefinitely"), "representative: vaultwarden #7530 quote rendered");
  ok(rep2.includes("maintainers could not reproduce this and closed it as not a bug"), "representative: #14747 rejection verdict rendered");
  ok(rep2.includes("maintainers classified this as a user configuration error"), "representative: #14795 rejection verdict rendered");
  ok(rep2.includes("reported once, not confirmed"), "representative: weak-signal chips rendered (glossary chip text)");
  ok((rep2.match(/users? reported/g) || []).length >= 4, "representative: per-card report counts rendered");

  // ---------- error path (bad input preserved) — fresh load back to the Check screen
  await page.goto(url, { waitUntil: "networkidle" });
  const box2 = page.locator("textarea").first();
  await box2.fill("hello world");
  await page.getByRole("button", { name: /check this stack/i }).click();
  await page.getByText(/paste a docker compose file/i).first().waitFor({ timeout: 10000 });
  ok(true, "bad input: plain message shown");
  ok((await box2.inputValue()) === "hello world", "bad input: typed text preserved");

  // ---------- mobile: first + result, no horizontal scroll
  const mob = await browser.newContext({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true });
  const mpage = await mob.newPage();
  await mpage.goto(url, { waitUntil: "networkidle" });
  const pill = await mpage.getByRole("button", { name: /check this stack/i }).boundingBox().catch(() => null);
  ok(!!pill && pill.height >= 44, "mobile: primary action at least 44px tall (first state)");
  await mpage.screenshot({ path: `${outDir}/mobile.png` });
  await mpage.getByRole("button", { name: /check this stack/i }).click();
  await mpage.getByText(/checked \d+ service/i).first().waitFor({ timeout: 15000 });
  await mpage.screenshot({ path: `${outDir}/mobile-result.png` });
  const overflow = await mpage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(overflow <= 1, "mobile 390px: no horizontal scrolling", `overflow ${overflow}px`);
} finally {
  await browser.close();
}
console.log(failures.length ? `\nSHARED CHECK FAILED: ${failures.length} assertion(s)` : "\nSHARED CHECK OK");
process.exit(failures.length ? 1 : 0);
