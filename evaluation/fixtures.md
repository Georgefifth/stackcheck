# Real-input fixtures: Stackcheck

Stackcheck processes user input (pasted docker compose files), so every case below is run through the real product in a real browser at http://localhost:5173 (paste → "Check this stack" → read the report). Expectations come from `contracts/slice.md`'s findings semantics and `project/claims.md`'s rules — never from the implementation. Real-input cases use published compose files exactly as their projects ship them (case 5's deviation is stated where it happens). Results, pass or fail, are recorded in `evaluation/fixture-results.md`.

Method: paste the input block unchanged (case 5: with the one stated substitution), click "Check this stack", read the rendered report. "Nothing invented" means no quote, count, verdict or finding appears that is not backed by a captured source.

## Real-input cases (public sources)

- **case 1 — Immich's official release compose, verbatim.** Source: https://github.com/immich-app/immich/releases/latest/download/docker-compose.yml (fetched 2026-12-02; header comments and trailing volumes block dropped, services block untouched). Expect: 4 cards (immich-server, immich-machine-learning, redis, database) with nothing invented and no finding claimed against a version the input does not name — the two immich images use the env template `${IMMICH_VERSION:-release}` (not a concrete version) so they are not version-checked and say the pin is not an exact version; the two digest-pinned images (`...@sha256:...`) parse to their underlying tags and honestly report no saved data. Summary "Checked 4 services — 0 with reports"; drop counter 0.

```yaml
services:
  immich-server:
    container_name: immich_server
    image: ghcr.io/immich-app/immich-server:${IMMICH_VERSION:-release}
    volumes:
      - ${UPLOAD_LOCATION}:/data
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
    image: ghcr.io/immich-app/immich-machine-learning:${IMMICH_VERSION:-release}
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
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    shm_size: 128mb
    restart: always
```

- **case 2 — Paperless-ngx's official postgres compose, verbatim.** Source: https://github.com/paperless-ngx/paperless-ngx/blob/main/docker/compose/docker-compose.postgres.yml (fetched 2026-12-02; the file's header comments and its trailing volumes block dropped, services block untouched). Expect: 3 cards (broker, db, webserver), nothing invented. `ghcr.io/paperless-ngx/paperless-ngx:latest` is a rolling tag, not a concrete version, so no finding is claimed against it and the card says the pin is not an exact version; `valkey:9-alpine` and `postgres:18` parse fine and honestly report no saved data. Summary "Checked 3 services — 0 with reports".

```yaml
services:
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
```

- **case 3 — Open WebUI's official compose, verbatim.** Source: https://github.com/open-webui/open-webui/blob/main/docker-compose.yaml (fetched 2026-12-02). Expect: 2 cards (ollama, open-webui), nothing invented. Both images use env templates (`${OLLAMA_DOCKER_TAG-latest}`, `${WEBUI_DOCKER_TAG-main}`) — not concrete versions — so both cards say the pin is not an exact version and claim no findings. Summary "Checked 2 services — 0 with reports".

```yaml
services:
  ollama:
    volumes:
      - ollama:/root/.ollama
    container_name: ollama
    pull_policy: always
    tty: true
    restart: unless-stopped
    image: ollama/ollama:${OLLAMA_DOCKER_TAG-latest}

  open-webui:
    build:
      context: .
      dockerfile: Dockerfile
    image: ghcr.io/open-webui/open-webui:${WEBUI_DOCKER_TAG-main}
    container_name: open-webui
    volumes:
      - open-webui:/app/backend/data
    depends_on:
      - ollama
    ports:
      - ${OPEN_WEBUI_PORT-3000}:8080
    environment:
      - 'OLLAMA_BASE_URL=http://ollama:11434'
      - 'WEBUI_SECRET_KEY='
    extra_hosts:
      - host.docker.internal:host-gateway
    restart: unless-stopped
```

- **case 4 — Grafana's official docs compose, verbatim.** Source: https://grafana.com/docs/grafana/latest/setup-grafana/installation/docker/ ("Run Grafana via Docker Compose" → "Save your Grafana data" example, fetched 2026-12-02). Expect: 1 card for `grafana/grafana-enterprise` saying the pin is not an exact version (no tag at all), nothing invented (the trailing `volumes:` block is not a service and produces no card). Summary "Checked 1 service — 0 with reports".

```yaml
services:
  grafana:
    image: grafana/grafana-enterprise
    container_name: grafana
    restart: unless-stopped
    volumes:
      - grafana-storage:/var/lib/grafana
volumes:
  grafana_storage: {}
```

- **case 5 — Immich's official compose with the concrete release pin their docs describe.** Source: the case 1 file (https://github.com/immich-app/immich/releases/latest/download/docker-compose.yml) with exactly one substitution: the `${IMMICH_VERSION:-release}` template on both immich images is replaced by the real release tag `v3.2.0` from the project's release series (https://github.com/immich-app/immich/releases) — the way a careful homelabber pins it. Expect: 4 cards with immich-server carrying the real version-matched report (1 user reported, the verbatim quote with its link and the word-for-word line, its maintainer verdict line) and — this is the point of the case — a re-pin step naming **v3.2.0, the tag in the pasted file** ("set the version back to ghcr.io/immich-app/immich-server:v3.2.0 before upgrading to v3.4.0"), never the fixture store's own example pin. machine-learning, redis and database carry no saved data and say so honestly. Summary "Checked 4 services — 1 with reports".

```yaml
services:
  immich-server:
    container_name: immich_server
    image: ghcr.io/immich-app/immich-server:v3.2.0
    volumes:
      - ${UPLOAD_LOCATION}:/data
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
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    shm_size: 128mb
    restart: always
```

## Edge and negative cases

- **case 6 (negative) — empty input.** Submit the empty box. Expect the plain message "Paste a docker compose file — the part with image: lines", no report, no invented cards.

- **case 7 (negative) — prose, not a compose file.** Input: `just some notes about my rack, no services here at all`. Expect the same plain message and — the product must not eat input — the typed text stays in the box.

- **case 8 (negative) — YAML with services but no image lines.** Input: `services:\n  web:\n    build: .\n`. Expect the same plain message (nothing can be version-checked without `image:` lines) and the input stays in the box.

- **case 9 (edge) — exact pins with no saved data at all.** Input: `services:\n  nginx:\n    image: nginx:1.27\n  redis:\n    image: redis:7.2\n`. Expect: 2 cards, each "No saved reports for this service yet", the report showing "Nothing reported for these versions" with the "saved data fetched 2026-12-02" note, zero invented findings.

- **case 10 (edge) — messy but valid real-world YAML.** Quoted image string with an exact pin, a comment on the same line, an env-template tag, a digest-pinned image and a major-only tag in one file. Input:

```yaml
# rack stack, pasted as-is from a working host
services:
  media:
    image: "jellyfin/jellyfin:12.3"   # pinned after the last break
  cache:
    image: redis:7.2
  db:
    image: postgres:18
  probe:
    image: ghcr.io/example/probe:${PROBE_TAG}
  vault:
    image: vaultwarden/server:1.36.0@sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
```

  Expect: 5 cards. `media` renders the jellyfin report despite the quoting and comment (2 users reported, quotes word for word, the "Not in the release notes" stamp with the 63-word notes, and a re-pin naming jellyfin/jellyfin:12.3). `vault` (digest after the tag) still checks vaultwarden/server:1.36.0 and renders its report with a re-pin naming 1.36.0. `probe` (env template) says the pin is not an exact version and claims nothing. `cache`/`db` honestly report no saved data. Summary counts equal the cards shown; drop counter 0.
