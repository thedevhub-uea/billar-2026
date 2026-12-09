import { describe, expect, it } from 'vitest';
import type { SaveEnvelope } from '@shared';
import { ApiClient, type FetchLike } from '../../src/api/api-client';
import { SyncService } from '../../src/api/sync-service';
import { MemoryStore } from '../../src/storage/key-value-store';
import { SaveManager } from '../../src/storage/save-manager';
import { emptyProfile } from '../../src/storage/save-schema';

/** In-memory imitation of the Django /api/v1/sync endpoint (same rules as backend/). */
class FakeServer {
  revision = 0;
  envelope: SaveEnvelope | null = null;
  updatedAt: string | null = null;

  fetch: FetchLike = async (url, init) => {
    const respond = (status: number, body: unknown) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    if (!url.endsWith('/sync')) return respond(404, {});
    if (init?.method === 'GET') return respond(200, this.state());
    const body = JSON.parse(String(init?.body)) as { baseRevision: number; envelope: SaveEnvelope };
    if (body.baseRevision !== this.revision) return respond(409, this.state());
    this.revision++;
    this.envelope = body.envelope;
    this.updatedAt = new Date().toISOString();
    return respond(200, this.state());
  };

  private state() {
    return { revision: this.revision, envelope: this.envelope, updatedAt: this.updatedAt };
  }
}

function computer(server: FakeServer, clock: { t: number }) {
  const store = new MemoryStore();
  const saves = new SaveManager({ store, now: () => new Date(clock.t) });
  const sync = new SyncService(
    new ApiClient('/api/v1', server.fetch, () => 'token'),
    saves,
    store,
    {
      uploadDelayMs: 0,
    },
  );
  return { saves, sync };
}

const withBest = (bestRound: number) => ({ profile: { ...emptyProfile(), bestRound } });

describe('SyncService', () => {
  it('progress made on computer A appears on computer B after login', async () => {
    const server = new FakeServer();
    const clock = { t: Date.parse('2026-12-01T10:00:00Z') };
    const a = computer(server, clock);
    const b = computer(server, clock);

    await a.saves.save(withBest(5));
    expect(await a.sync.start('mafer')).toEqual({ action: 'uploaded' });
    expect(server.revision).toBe(1);

    const outcome = await b.sync.start('mafer');
    expect(outcome.action).toBe('downloaded');
    expect(b.saves.profile.bestRound).toBe(5);

    // Nothing changed since: second sync does nothing.
    expect(await b.sync.syncNow()).toEqual({ action: 'none' });
  });

  it('keeps going both ways', async () => {
    const server = new FakeServer();
    const clock = { t: Date.parse('2026-12-01T10:00:00Z') };
    const a = computer(server, clock);
    const b = computer(server, clock);
    await a.saves.save(withBest(1));
    await a.sync.start('u');
    await b.sync.start('u');

    clock.t += 60_000;
    await b.saves.save(withBest(2));
    expect(await b.sync.syncNow()).toEqual({ action: 'uploaded' });
    expect((await a.sync.syncNow()).action).toBe('downloaded');
    expect(a.saves.profile.bestRound).toBe(2);
  });

  it('when both computers changed, the most recent save wins', async () => {
    const server = new FakeServer();
    const clock = { t: Date.parse('2026-12-01T10:00:00Z') };
    const a = computer(server, clock);
    const b = computer(server, clock);
    await a.saves.save(withBest(1));
    await a.sync.start('u');
    await b.sync.start('u');

    clock.t += 1000;
    await a.saves.save(withBest(3)); // older change
    await a.sync.syncNow();
    clock.t += 1000;
    await b.saves.save(withBest(4)); // newer change, made offline

    const outcome = await b.sync.syncNow();
    expect(outcome).toMatchObject({ action: 'conflict', winner: 'local' });
    expect(server.revision).toBe(3);
    expect((await a.sync.syncNow()).action).toBe('downloaded');
    expect(a.saves.profile.bestRound).toBe(4);
  });

  it('sends the CSRF token on writes', async () => {
    const server = new FakeServer();
    const seen: (string | undefined)[] = [];
    const spy: FetchLike = (url, init) => {
      seen.push((init?.headers as Record<string, string>)['X-CSRFToken']);
      return server.fetch(url, init);
    };
    const api = new ApiClient('/api/v1', spy, () => 'abc');
    await api.getSave();
    await api.putSave({ schemaVersion: 1, engineVersion: '0', revision: 1, data: {} }, 0);
    expect(seen).toEqual([undefined, 'abc']);
  });

  it('reports offline instead of throwing', async () => {
    const saves = new SaveManager({ store: new MemoryStore() });
    const offline: FetchLike = () => Promise.reject(new TypeError('Failed to fetch'));
    const sync = new SyncService(new ApiClient('/api/v1', offline), saves, new MemoryStore());
    expect(await sync.start('u')).toEqual({ action: 'skipped', reason: 'offline' });
    sync.stop();
  });
});
