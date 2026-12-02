#!/usr/bin/env node
// Real-input fixture runner (evaluation/fixtures.md). Drives the real product
// in a real browser: paste each case's input unchanged, click "Check this
// stack", read the rendered report against the case's stated expectation.
//
//   node scripts/browser/fixtures-run.mjs [http://localhost:5173]
//
// Writes evidence/fixtures-run.json and prints the fixture-results table rows.

import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const URL_BASE = process.argv[2] || "http://localhost:5173";
const OUT = path.resolve("evidence");
fs.mkdirSync(OUT, { recursive: true });

const BAD_INPUT = "Paste a docker compose file — the part with image: lines";
const NOT_EXACT = "No exact version pinned — use an exact tag like 1.2.3 after the image name to check reports";
const NO_DATA = "No saved reports for this service yet";

const CASE1 = `services:
  immich-server:
    container_name: immich_server
    image: ghcr.io/immich-app/immich-server:\${IMMICH_VERSION:-release}
    volumes:
      - \${UPLOAD_LOCATION}:/data
      - /etc/localtime:/etc/localtime:ro
    env_file:
      - .env
    ports:
      - '2283:2283'
    depends_on:
      - redis
      - database
    restart: always

  immich-machine-learning:
    container_name: immich_machine_learning
    image: ghcr.io/immich-app/immich-machine-learning:\${IMMICH_VERSION:-release}
    volumes:
      - model-cache:/cache
    env_file:
      - .env
    restart: always

  redis:
    container_name: immich_redis
    image: docker.io/valkey/valkey:9@sha256:418652cfb58ef879d4978c33553735d7147016032d5aefaa14c828e611eb9dfd
    restart: always

  database:
    container_name: immich_postgres
    image: ghcr.io/immich-app/postgres:14-vectorchord0.4.3-pgvectors0.2.0@sha256:bcf63357191b76a916ae5eb93464d65c07511da41e3bf7a8416db519b40b1c23
    environment:
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    shm_size: 128mb
    restart: always
`;

const CASE2 = `services:
  broker:
    image: docker.io/valkey/valkey:9-alpine
    restart: unless-stopped
    volumes:
      - redisdata:/data
  db:
    image: docker.io/library/postgres:18
    restart: unless-stopped
    volumes:
      - pgdata:/var/lib/postgresql
    environment:
      POSTGRES_DB: paperless
      POSTGRES_USER: paperless
      POSTGRES_PASSWORD: paperless
  webserver:
    image: ghcr.io/paperless-ngx/paperless-ngx:latest
    restart: unless-stopped
    depends_on:
      - db
      - broker
    ports:
      - "8000:8000"
    environment:
      PAPERLESS_REDIS: redis://broker:6379
      PAPERLESS_DBHOST: db
      PAPERLESS_DBENGINE: postgresql
`;

const CASE3 = `services:
  ollama:
    volumes:
      - ollama:/root/.ollama
    container_name: ollama
    pull_policy: always
    tty: true
    restart: unless-stopped
    image: ollama/ollama:\${OLLAMA_DOCKER_TAG-latest}

  open-webui:
    build:
      context: .
      dockerfile: Dockerfile
    image: ghcr.io/open-webui/open-webui:\${WEBUI_DOCKER_TAG-main}
    container_name: open-webui
    volumes:
      - open-webui:/app/backend/data
    depends_on:
      - ollama
    ports:
      - \${OPEN_WEBUI_PORT-3000}:8080
    environment:
      - 'OLLAMA_BASE_URL=http://ollama:11434'
      - 'WEBUI_SECRET_KEY='
    extra_hosts:
      - host.docker.internal:host-gateway
    restart: unless-stopped
`;

const CASE4 = `services:
  grafana:
    image: grafana/grafana-enterprise
    container_name: grafana
    restart: unless-stopped
    volumes:
      - grafana-storage:/var/lib/grafana
volumes:
  grafana_storage: {}
`;

const CASE5 = `services:
  immich-server:
    container_name: immich_server
    image: ghcr.io/immich-app/immich-server:v3.2.0
    volumes:
      - \${UPLOAD_LOCATION}:/data
    env_file:
      - .env
    ports:
      - '2283:2283'
    depends_on:
      - redis
      - database
    restart: always

  immich-machine-learning:
    container_name: immich_machine_learning
    image: ghcr.io/immich-app/immich-machine-learning:v3.2.0
    volumes:
      - model-cache:/cache
    restart: always

  redis:
    container_name: immich_redis
    image: docker.io/valkey/valkey:9@sha256:418652cfb58ef879d4978c33553735d7147016032d5aefaa14c828e611eb9dfd
    restart: always

  database:
    container_name: immich_postgres
    image: ghcr.io/immich-app/postgres:14-vectorchord0.4.3-pgvectors0.2.0@sha256:bcf63357191b76a916ae5eb93464d65c07511da41e3bf7a8416db519b40b1c23
    environment:
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    shm_size: 128mb
    restart: always
`;

const CASE7 = "just some notes about my rack, no services here at all";
const CASE8 = `services:
  web:
    build: .
`;
const CASE9 = `services:
  nginx:
    image: nginx:1.27
  redis:
    image: redis:7.2
`;
const CASE10 = `# rack stack, pasted as-is from a working host
services:
  media:
    image: "jellyfin/jellyfin:12.3"   # pinned after the last break
  cache:
    image: redis:7.2
  db:
    image: postgres:18
  probe:
    image: ghcr.io/example/probe:\${PROBE_TAG}
  vault:
    image: vaultwarden/server:1.36.0@sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
`;

const cases = [
  {
    n: 1,
    title: "Immich official release compose (env-template and digest tags)",
    input: CASE1,
    expect: [
      ["summary reads Checked 4 services — 0 with reports", (f) => f.summary === "Checked 4 services — 0 with reports"],
      ["immich-server: env-template tag is not an exact version, nothing claimed", (f) => f.cardMessages["immich-server"] === NOT_EXACT],
      ["immich-machine-learning: same honest message", (f) => f.cardMessages["immich-machine-learning"] === NOT_EXACT],
      ["redis (digest pin): no saved data, nothing invented", (f) => f.cardMessages.redis === NO_DATA],
      ["database (digest pin): no saved data, nothing invented", (f) => f.cardMessages.database === NO_DATA],
      ["no quotes, no findings rendered", (f) => f.quotes === 0 && f.findingCards === 0],
      ["drop counter 0", (f) => f.drop === "Claims dropped by the quote check: 0"],
    ],
  },
  {
    n: 2,
    title: "Paperless-ngx official postgres compose (rolling :latest tag)",
    input: CASE2,
    expect: [
      ["summary reads Checked 3 services — 0 with reports", (f) => f.summary === "Checked 3 services — 0 with reports"],
      ["webserver :latest is not an exact version, no finding claimed", (f) => f.cardMessages.webserver === NOT_EXACT],
      ["broker: no saved data", (f) => f.cardMessages.broker === NO_DATA],
      ["db: no saved data", (f) => f.cardMessages.db === NO_DATA],
      ["no quotes rendered", (f) => f.quotes === 0],
    ],
  },
  {
    n: 3,
    title: "Open WebUI official compose (env-template tags)",
    input: CASE3,
    expect: [
      ["summary reads Checked 2 services — 0 with reports", (f) => f.summary === "Checked 2 services — 0 with reports"],
      ["ollama env-template tag: not an exact version", (f) => f.cardMessages.ollama === NOT_EXACT],
      ["open-webui env-template tag: not an exact version", (f) => f.cardMessages["open-webui"] === NOT_EXACT],
      ["no quotes rendered", (f) => f.quotes === 0],
    ],
  },
  {
    n: 4,
    title: "Grafana official docs compose (untagged image)",
    input: CASE4,
    expect: [
      ["one card only (the volumes block is not a service)", (f) => f.cards === 1],
      ["summary reads Checked 1 service — 0 with reports", (f) => f.summary === "Checked 1 service — 0 with reports"],
      ["untagged grafana: not an exact version", (f) => f.cardMessages.grafana === NOT_EXACT],
    ],
  },
  {
    n: 5,
    title: "Immich official compose with its documented release pin (v3.2.0)",
    input: CASE5,
    expect: [
      ["summary reads Checked 4 services — 1 with reports", (f) => f.summary === "Checked 4 services — 1 with reports"],
      ["immich-server shows the version-matched report (1 user reported)", (f) => f.immichCount === "1 user reported"],
      ["the verbatim quote renders with its word-for-word line", (f) => f.immichQuotes >= 1 && f.immichVerified >= 1],
      ["re-pin names the pasted tag v3.2.0", (f) => (f.immichRepin || "").includes("ghcr.io/immich-app/immich-server:v3.2.0")],
      ["re-pin never names the fixture store's example pin v3.1.0", (f) => !(f.immichRepin || "").includes("v3.1.0")],
      ["other three cards honestly report no saved data", (f) => f.cardMessages["immich-machine-learning"] === NO_DATA && f.cardMessages.redis === NO_DATA && f.cardMessages.database === NO_DATA],
    ],
  },
  {
    n: 6,
    title: "empty input (negative)",
    input: "",
    expect: [
      ["plain message shown", (f) => f.error === BAD_INPUT],
      ["no report rendered", (f) => !f.isReport],
    ],
  },
  {
    n: 7,
    title: "prose, not a compose file (negative)",
    input: CASE7,
    expect: [
      ["plain message shown", (f) => f.error === BAD_INPUT],
      ["typed text stays in the box", (f) => f.boxValue === CASE7],
    ],
  },
  {
    n: 8,
    title: "YAML with services but no image lines (negative)",
    input: CASE8,
    expect: [
      ["plain message shown", (f) => f.error === BAD_INPUT],
      ["typed text stays in the box", (f) => f.boxValue === CASE8],
    ],
  },
  {
    n: 9,
    title: "exact pins with no saved data (edge)",
    input: CASE9,
    expect: [
      ["summary reads Checked 2 services — 0 with reports", (f) => f.summary === "Checked 2 services — 0 with reports"],
      ["both cards say no saved reports", (f) => f.cardMessages.nginx === NO_DATA && f.cardMessages.redis === NO_DATA],
      ["Nothing reported for these versions with the saved-data note", (f) => f.emptyNote.includes("Nothing reported for these versions") && f.emptyNote.includes("fetched 2026-12-02")],
      ["no invented findings", (f) => f.quotes === 0 && f.findingCards === 0],
    ],
  },
  {
    n: 10,
    title: "messy but valid YAML: quotes, comment, env tag, digest, major-only (edge)",
    input: CASE10,
    expect: [
      ["summary reads Checked 5 services — 2 with reports", (f) => f.summary === "Checked 5 services — 2 with reports"],
      ["media (quoted jellyfin pin) renders the jellyfin report: 2 users reported", (f) => f.mediaCount === "2 users reported"],
      ["the Not in the release notes stamp renders", (f) => f.mediaStamp === "Not in the release notes"],
      ["media re-pin names jellyfin/jellyfin:12.3", (f) => (f.mediaRepin || "").includes("jellyfin/jellyfin:12.3")],
      ["vault (digest after tag) renders the vaultwarden report", (f) => f.vaultQuotes >= 1],
      ["vault re-pin names vaultwarden/server:1.36.0", (f) => (f.vaultRepin || "").includes("vaultwarden/server:1.36.0")],
      ["probe (env tag) claims nothing", (f) => f.cardMessages.probe === NOT_EXACT],
      ["cache and db honestly report no saved data", (f) => f.cardMessages.cache === NO_DATA && f.cardMessages.db === NO_DATA],
      ["drop counter 0", (f) => f.drop === "Claims dropped by the quote check: 0"],
    ],
  },
];

const browser = await chromium.launch();
const records = [];
let fails = 0;

for (const testCase of cases) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await context.newPage();
  await page.goto(URL_BASE, { waitUntil: "networkidle" });
  await page.evaluate(() => window.localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("#compose").fill(testCase.input);
  await page.locator(".primary-button").click();
  await page.waitForSelector(".report-shell, .field-error", { timeout: 10000 });
  await page.waitForTimeout(250);

  const facts = await page.evaluate(() => {
    const cards = [...document.querySelectorAll(".service-card")];
    const cardMessages = {};
    let findingCards = 0;
    for (const card of cards) {
      const service = card.querySelector("h2")?.textContent?.trim() || "?";
      const msg = card.querySelector(".row-message");
      cardMessages[service] = msg ? msg.textContent.trim() : "";
      if (card.querySelector(".chip-ink, .chip-warning, .service-finding, .service-dispute")) findingCards += 1;
    }
    const textOf = (sel) => (document.querySelector(sel)?.textContent || "").trim();
    const card = (service) => {
      const el = cards.find((c) => c.querySelector("h2")?.textContent?.trim() === service);
      if (!el) return {};
      return {
        count: (el.querySelector(".card-count strong")?.textContent || "").trim(),
        quotes: el.querySelectorAll(".quote-text").length,
        verified: el.querySelectorAll(".verified-line").length,
        repin: (el.querySelector(".repin-text")?.textContent || "").trim(),
        stamp: (el.querySelector(".stamp")?.textContent || "").trim(),
      };
    };
    const immich = card("immich-server");
    const media = card("media");
    const vault = card("vault");
    return {
      isReport: Boolean(document.querySelector(".report-shell")),
      summary: textOf(".report-header h1"),
      error: textOf(".field-error"),
      drop: textOf(".drop-counter"),
      emptyNote: textOf(".empty-state"),
      boxValue: document.querySelector("#compose")?.value ?? "",
      cards: cards.length,
      cardMessages,
      findingCards,
      quotes: document.querySelectorAll(".quote-text").length,
      immichCount: immich.count,
      immichQuotes: immich.quotes,
      immichVerified: immich.verified,
      immichRepin: immich.repin,
      mediaCount: media.count,
      mediaStamp: media.stamp,
      mediaRepin: media.repin,
      vaultQuotes: vault.quotes,
      vaultRepin: vault.repin,
    };
  });

  const checks = testCase.expect.map(([name, fn]) => {
    let ok = false;
    try {
      ok = Boolean(fn(facts));
    } catch {
      ok = false;
    }
    if (!ok) fails += 1;
    return { name, ok };
  });
  if (testCase.n === 5 || testCase.n === 10) {
    await page.screenshot({ path: path.join(OUT, `fixture-case-${testCase.n}.png`), fullPage: true });
  }
  records.push({ case: testCase.n, title: testCase.title, checks, facts, pass: checks.every((c) => c.ok) });
  const failed = checks.filter((c) => !c.ok).map((c) => c.name);
  console.log(`case ${testCase.n}: ${checks.every((c) => c.ok) ? "pass" : "FAIL"} — ${testCase.title}${failed.length ? ` | failed: ${failed.join("; ")}` : ""}`);
  await context.close();
}

await browser.close();
fs.writeFileSync(
  path.join(OUT, "fixtures-run.json"),
  `${JSON.stringify({ tested_at: new Date().toISOString(), url: URL_BASE, records }, null, 2)}\n`,
);
console.log(`\n${fails ? `${fails} failing expectation(s)` : "all expectations met"} — evidence/fixtures-run.json`);
process.exit(fails ? 1 : 0);
