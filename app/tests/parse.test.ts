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

  it("treats compose variables, rolling aliases and digests as not exact pins", () => {
    // ${VAR:-default} contains colons — the tag separator is the first one after
    // the name, and a variable names no exact version.
    expect(parseImage("ghcr.io/immich-app/immich-server:${IMMICH_VERSION:-release}")).toEqual({
      repository: "ghcr.io/immich-app/immich-server",
      tag: null,
    });
    expect(parseImage("ghcr.io/paperless-ngx/paperless-ngx:latest")).toEqual({
      repository: "ghcr.io/paperless-ngx/paperless-ngx",
      tag: null,
    });
    expect(parseImage("postgres@sha256:418652cfb58ef879d4978c33553735d7147016032d5aefaa14c828e611eb9dfd")).toEqual({
      repository: "postgres",
      tag: null,
    });
    // A digest after a concrete tag keeps the tag: that is the exact version.
    expect(parseImage("vaultwarden/server:1.36.0@sha256:0123")).toEqual({
      repository: "vaultwarden/server",
      tag: "1.36.0",
    });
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
