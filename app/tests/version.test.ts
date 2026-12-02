import { describe, expect, it } from "vitest";
import { compareVersions, runCheck } from "../server/pipeline.mjs";

const jellyfin = (tag: string) => `services:
  jellyfin:
    image: jellyfin/jellyfin:${tag}
`;

describe("version matching", () => {
  it("orders version strings without treating v prefixes as different", () => {
    expect(compareVersions("12.3", "12.4")).toBe(-1);
    expect(compareVersions("v3.1.0", "v3.4.0")).toBe(-1);
    expect(compareVersions("13.3.1", "13.3.1")).toBe(0);
    expect(compareVersions("1.37.1", "1.36.0")).toBe(1);
  });

  it("matches the jellyfin 12.3 pin to the 12.4 reports", () => {
    const result = runCheck(jellyfin("12.3")) as any;
    const card = result.cards![0];
    expect(card.confirmed).toHaveLength(1);
    expect((card.confirmed[0] as any).affected_version).toBe("12.4");
  });

  it("matches no report for a pin newer than every covered report (12.5)", () => {
    const result = runCheck(jellyfin("12.5")) as any;
    const card = result.cards![0];
    expect(card.confirmed).toHaveLength(0);
    expect(card.status).toBe("none");
    expect(card.message).toContain("No reports for this upgrade");
    expect(card.message).toContain("newest saved report is for 12.4");
    expect(result.summary!.confirmed_cards).toBe(0);
  });
});
