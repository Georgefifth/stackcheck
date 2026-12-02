import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import YAML from "yaml";
import { gateClaims, quoteMatches, runCheck } from "../server/pipeline.mjs";

const root = path.resolve(process.cwd(), "..");

function readRaw(name: string): any {
  return JSON.parse(fs.readFileSync(path.join(root, "evidence", "fixtures-raw", name), "utf8"));
}

function grafanaIssue() {
  const search = readRaw("grafana-search.json");
  const issue = (search.items || []).find((item: any) => item.number === 138872);
  if (!issue) throw new Error("grafana #138872 missing from raw data");
  return issue;
}

describe("quote-or-drop gate self-test", () => {
  const seeded = YAML.parse(
    fs.readFileSync(path.join(root, "evidence", "gate-selftest", "seeded-corrupted-stack.yml"), "utf8"),
  );

  it("passes the real quote and rejects the seeded corrupted quote against the stored raw body", () => {
    const raw = grafanaIssue();
    expect(seeded.report.source).toBe(raw.html_url);
    expect(quoteMatches(raw.body, seeded.report.real_quote)).toBe(true);
    expect(quoteMatches(raw.body, seeded.report.corrupted_quote)).toBe(false);
  });

  it("drops exactly one seeded claim while accepting the real one", () => {
    const raw = grafanaIssue();
    const result = gateClaims(raw.body, [
      { quote: seeded.report.real_quote },
      { quote: seeded.report.corrupted_quote },
    ]);
    expect(result.accepted).toHaveLength(1);
    expect(result.accepted[0].quote).toBe(seeded.report.real_quote);
    expect(result.dropped).toBe(1);
  });

  it("renders the real grafana report but never the corrupted claim, with a drop counter of one", () => {
    const result = runCheck(seeded.compose) as any;
    expect(result.error).toBeUndefined();
    expect(result.cards).toHaveLength(1);
    const card = result.cards![0];
    expect(card.confirmed).toHaveLength(1);
    const rendered = card.confirmed[0] as any;
    expect(rendered.quote.text).toBe(seeded.report.real_quote);
    expect(JSON.stringify(result.cards)).not.toContain(seeded.report.corrupted_quote);
    expect(result.drop_count).toBe(1);
  });
});
