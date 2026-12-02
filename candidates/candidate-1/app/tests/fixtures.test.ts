import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeWhitespace, quoteMatches, runCheck } from "../server/pipeline.mjs";

const root = path.resolve(process.cwd(), "..");
const store = JSON.parse(fs.readFileSync(path.join(process.cwd(), "server", "fixtures", "store.json"), "utf8"));

function rawIssues(): Map<string, any> {
  const map = new Map<string, any>();
  const dir = path.join(root, "evidence", "fixtures-raw");
  for (const file of fs.readdirSync(dir)) {
    if (file.endsWith("-search.json")) {
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
      for (const item of data.items || []) map.set(item.html_url, item);
    }
  }
  const gitea = JSON.parse(fs.readFileSync(path.join(dir, "gitea-37390-issue.json"), "utf8"));
  map.set(gitea.html_url, gitea);
  return map;
}

describe("fixture store", () => {
  it("keeps every rendered manifest quote inside its raw source", () => {
    const issues = rawIssues();
    let checked = 0;
    for (const service of Object.values<any>(store.services)) {
      for (const report of service.reports) {
        const sourceText = report.quote.kind === "issue title" ? report.raw_title : report.raw_text;
        const raw = issues.get(report.quote.source.split(" (")[0]);
        expect(raw, `raw issue for ${report.id}`).toBeTruthy();
        const independentSource = report.quote.kind === "issue title" ? raw.title : raw.body;
        expect(normalizeWhitespace(independentSource)).toContain(normalizeWhitespace(report.quote.text));
        expect(quoteMatches(sourceText, report.quote.text)).toBe(true);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThanOrEqual(7);
  });

  it("applies the counting rule: jellyfin is exactly 2 users reported", () => {
    const result = runCheck(`services:
  jellyfin:
    image: jellyfin/jellyfin:12.3
`) as any;
    const card = result.cards![0];
    expect(card.count_label).toBe("2 users reported");
    const report = card.confirmed[0] as any;
    expect(report.count).toBe(2);
    expect(report.related).toHaveLength(1);
    expect(report.related[0].note).toContain("not counted");
  });

  it("classifies both paperless reports as maintainer-rejected weak signals", () => {
    const result = runCheck(`services:
  paperless-ngx:
    image: ghcr.io/paperless-ngx/paperless-ngx:3.3.0
`) as any;
    const card = result.cards![0];
    expect(card.confirmed).toHaveLength(0);
    expect(card.weak).toHaveLength(2);
    expect(card.status).toBe("weak");
    const lines = card.weak.map((report: any) => report.verdict.line);
    expect(lines).toContain("maintainers could not reproduce this and closed it as not a bug");
    expect(lines).toContain("maintainers classified this as a user configuration error");
    expect(result.summary!.confirmed_cards).toBe(0);
  });

  it("renders the representative case with exactly four confirmed cards", () => {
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
    image: ghcr.io/paperless-ngx/paperless-ngx:3.3.0
`;
    const result = runCheck(compose) as any;
    expect(result.summary!.text).toBe("Checked 5 services — 4 with reports");
    expect(result.summary!.confirmed_cards).toBe(4);
    expect(result.drop_count).toBe(1);
  });
});
