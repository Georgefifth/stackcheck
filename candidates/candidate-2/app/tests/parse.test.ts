import { describe, it, expect } from 'vitest';
import { parsePins, splitImage } from '../server/lib/check.mjs';

const EXAMPLE = `services:
  jellyfin:
    image: jellyfin/jellyfin:12.3
  gitea:
    image: gitea/gitea:1.25.4
  nginx:
    image: nginx:1.27
  redis:
    image: redis:7.2
  postgres:
    image: postgres:16.4
`;

describe('compose image-pin parsing', () => {
  it('parses every pinned service with its exact tag', () => {
    const pins = parsePins(EXAMPLE);
    expect(pins.map((p) => [p.service, p.image])).toEqual([
      ['jellyfin', 'jellyfin/jellyfin:12.3'],
      ['gitea', 'gitea/gitea:1.25.4'],
      ['nginx', 'nginx:1.27'],
      ['redis', 'redis:7.2'],
      ['postgres', 'postgres:16.4'],
    ]);
    expect(pins[0].tag).toBe('12.3');
  });

  it('handles registry forms (ghcr.io) and keeps the org in the repo', () => {
    const pins = parsePins(
      `services:
  immich-server:
    image: ghcr.io/immich-app/immich-server:v3.1.0
  paperless:
    image: ghcr.io/paperless-ngx/paperless-ngx:3.3.0
`
    );
    expect(pins[0].registry).toBe('ghcr.io');
    expect(pins[0].repo).toBe('immich-app/immich-server');
    expect(pins[0].tag).toBe('v3.1.0');
    expect(pins[1].repo).toBe('paperless-ngx/paperless-ngx');
  });

  it('splits bare repo:tag images', () => {
    expect(splitImage('nginx:1.27')).toEqual({ registry: null, repo: 'nginx', tag: '1.27' });
    expect(splitImage('postgres:16.4')).toEqual({ registry: null, repo: 'postgres', tag: '16.4' });
  });

  it('returns no pins for empty or non-compose input', () => {
    expect(parsePins('')).toEqual([]);
    expect(parsePins('not a compose file at all')).toEqual([]);
    expect(parsePins('services: {}')).toEqual([]);
  });
});
