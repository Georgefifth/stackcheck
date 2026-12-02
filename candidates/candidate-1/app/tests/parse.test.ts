import { describe, expect, it } from "vitest";
import { parseCompose, parseImage } from "../server/pipeline.mjs";

describe("compose parsing", () => {
  it("extracts one exact pin per image service", () => {
    const parsed = parseCompose(`services:
  jellyfin:
    image: jellyfin/jellyfin:12.3
  immich-server:
    image: ghcr.io/immich-app/immich-server:v3.1.0
  vaultwarden:
    image: vaultwarden/server:1.36.0
`);
    expect(parsed.error).toBeUndefined();
    expect(parsed.services).toEqual([
      { name: "jellyfin", image: "jellyfin/jellyfin:12.3", repository: "jellyfin/jellyfin", tag: "12.3" },
      {
        name: "immich-server",
        image: "ghcr.io/immich-app/immich-server:v3.1.0",
        repository: "ghcr.io/immich-app/immich-server",
        tag: "v3.1.0",
      },
      {
        name: "vaultwarden",
        image: "vaultwarden/server:1.36.0",
        repository: "vaultwarden/server",
        tag: "1.36.0",
      },
    ]);
  });

  it("handles repo/name:tag and a registry without a tag", () => {
    expect(parseImage("grafana/grafana:13.1.4")).toEqual({ repository: "grafana/grafana", tag: "13.1.4" });
    expect(parseImage("ghcr.io/paperless-ngx/paperless-ngx:3.3.0")).toEqual({
      repository: "ghcr.io/paperless-ngx/paperless-ngx",
      tag: "3.3.0",
    });
    expect(parseImage("nginx")).toEqual({ repository: "nginx", tag: null });
  });

  it("returns the plain bad-input message for empty or non-compose text", () => {
    expect(parseCompose("").error).toBe("Paste a docker compose file — the part with image: lines");
    expect(parseCompose("just some notes, no services").error).toBe(
      "Paste a docker compose file — the part with image: lines",
    );
    expect(parseCompose("services:\n  web:\n    build: .\n").error).toBe(
      "Paste a docker compose file — the part with image: lines",
    );
  });
});
