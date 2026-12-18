import { describe, expect, it, vi } from 'vitest';
import { GameEngine } from '../../src/engine/game-engine';
import { createMockPorts } from '../../src/engine/mocks';
import { MemoryStore } from '../../src/storage/key-value-store';
import { attachAutosave } from '../../src/storage/autosave';
import { ImportError, SaveManager } from '../../src/storage/save-manager';
import { emptyProfile } from '../../src/storage/save-schema';

const KEY = 'pocket-chaos:save';

function makeEngine() {
  return new GameEngine({ ports: createMockPorts({ cpuDelayMs: 0 }), createSeed: () => 'seed-1' });
}

function sampleSnapshot() {
  const engine = makeEngine();
  engine.startRun();
  engine.beginRound();
  return engine.snapshot()!;
}

describe('SaveManager', () => {
  it('returns empty when nothing was saved', async () => {
    const saves = new SaveManager({ store: new MemoryStore() });
    expect(await saves.load()).toEqual({ status: 'empty' });
  });

  it('saves and loads back with an envelope and increasing revision', async () => {
    const store = new MemoryStore();
    const saves = new SaveManager({ store });
    await saves.save({ game: sampleSnapshot() });
    const second = await saves.save({ profile: { ...emptyProfile(), bestRound: 3 } });
    expect(second.revision).toBe(2);
    expect(second.schemaVersion).toBe(3);
    expect(second.data.game).not.toBeNull(); // kept from the first save

    const reloaded = new SaveManager({ store });
    const result = await reloaded.load();
    expect(result.status).toBe('ok');
    expect(reloaded.revision).toBe(2);
    expect(reloaded.profile.bestRound).toBe(3);
  });

  it('refuses to write invalid data (bug protection)', async () => {
    const saves = new SaveManager({ store: new MemoryStore() });
    const bad = { ...sampleSnapshot(), phase: 'playback' as const };
    await expect(saves.save({ game: bad })).rejects.toThrow();
  });

  it('damaged JSON falls back to the previous good save and is quarantined', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const store = new MemoryStore();
    const saves = new SaveManager({ store });
    await saves.save({ profile: { ...emptyProfile(), bestRound: 1 } });
    await saves.save({ profile: { ...emptyProfile(), bestRound: 2 } });
    store.data.set(KEY, '{"schemaVersion":1, "data": {trunc');

    const reloaded = new SaveManager({ store });
    const result = await reloaded.load();
    expect(result).toMatchObject({ status: 'ok', fromBackup: true });
    expect(reloaded.profile.bestRound).toBe(1);
    expect((await store.keys(`${KEY}:quarantine:`)).length).toBe(1);
  });

  it('damaged save with no backup starts fresh without throwing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const store = new MemoryStore();
    store.data.set(
      KEY,
      JSON.stringify({ schemaVersion: 1, engineVersion: 'x', revision: 4, data: { nope: 1 } }),
    );
    const saves = new SaveManager({ store });
    const result = await saves.load();
    expect(result).toMatchObject({ status: 'recovered', reason: 'corrupt' });
    expect(saves.data?.game).toBeNull();
    expect(store.data.get(KEY)).toBeDefined(); // original untouched until next save
  });

  it('a save from a newer game version is not lost', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const store = new MemoryStore();
    const future = JSON.stringify({
      schemaVersion: 99,
      engineVersion: '9.0.0',
      revision: 1,
      data: {},
    });
    store.data.set(KEY, future);
    const saves = new SaveManager({ store });
    expect(await saves.load()).toMatchObject({ status: 'recovered', reason: 'too_new' });
    const quarantined = await store.keys(`${KEY}:quarantine:`);
    expect(store.data.get(quarantined[0]!)).toBe(future);
  });

  it('migrates an old save step by step and writes the upgraded version', async () => {
    const store = new MemoryStore();
    // Pretend version 1 had "best" instead of "bestRound" and version 2 is current.
    const v1 = {
      schemaVersion: 1,
      engineVersion: '0.0.1',
      revision: 7,
      data: {
        savedAt: '2026-01-01T00:00:00.000Z',
        game: null,
        profile: { best: 4, runsPlayed: 2, unlocks: [], settings: {} },
      },
    };
    store.data.set(KEY, JSON.stringify(v1));
    const migrations = {
      1: (data: unknown) => {
        const d = data as { profile: { best: number } & Record<string, unknown> };
        const { best, ...rest } = d.profile;
        return { ...d, profile: { ...rest, bestRound: best } };
      },
    };
    const saves = new SaveManager({ store, schemaVersion: 2, migrations });
    const result = await saves.load();
    expect(result).toMatchObject({ status: 'ok', migratedFrom: 1 });
    expect(saves.profile.bestRound).toBe(4);
    expect(JSON.parse(store.data.get(KEY)!).schemaVersion).toBe(2);
  });

  it('migrates v1 game snapshots with unassigned groups', async () => {
    const { rulesState, ...snapshot } = sampleSnapshot();
    void rulesState;
    const store = new MemoryStore();
    store.data.set(
      KEY,
      JSON.stringify({
        schemaVersion: 1,
        engineVersion: '0.1.0',
        revision: 3,
        data: { savedAt: '2026-01-01T00:00:00.000Z', game: snapshot, profile: emptyProfile() },
      }),
    );
    const saves = new SaveManager({ store });
    const result = await saves.load();
    expect(result).toMatchObject({ status: 'ok', migratedFrom: 1 });
    expect(saves.data?.game?.rulesState).toEqual({ groups: { player: null, cpu: null } });
    expect(JSON.parse(store.data.get(KEY)!).schemaVersion).toBe(3);
  });

  it('a missing migration is treated as a damaged save, not a crash', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const store = new MemoryStore();
    store.data.set(
      KEY,
      JSON.stringify({ schemaVersion: 0, engineVersion: 'x', revision: 1, data: {} }),
    );
    const saves = new SaveManager({ store });
    expect((await saves.load()).status).toBe('recovered');
  });

  it('export + import moves a save to another browser; invalid imports are rejected', async () => {
    const a = new SaveManager({ store: new MemoryStore() });
    await a.save({ game: sampleSnapshot(), profile: { ...emptyProfile(), unlocks: ['gold-cue'] } });
    const json = a.exportJson();

    const b = new SaveManager({ store: new MemoryStore() });
    const data = await b.importJson(json);
    expect(data.profile.unlocks).toEqual(['gold-cue']);
    expect(data.game?.seed).toBe('seed-1');

    await expect(b.importJson('not json')).rejects.toBeInstanceOf(ImportError);
    await expect(b.importJson('{"schemaVersion":1}')).rejects.toBeInstanceOf(ImportError);
  });
});

describe('autosave + reload', () => {
  it('reloading the page continues the game where it was left', async () => {
    const store = new MemoryStore();

    // --- first page load: play one shot
    const saves1 = new SaveManager({ store });
    await saves1.load();
    const engine1 = makeEngine();
    const auto = attachAutosave(engine1, saves1);
    engine1.startRun();
    engine1.beginRound();
    engine1.startCharging();
    engine1.shoot({ angle: 0, power: 0.9, spin: { x: 0, y: 0 } });
    engine1.skipPlayback();
    await auto.flush();
    const expected = engine1.snapshot();

    // --- "reload": brand-new objects reading the same storage
    const saves2 = new SaveManager({ store });
    const loaded = await saves2.load();
    expect(loaded.status).toBe('ok');
    const engine2 = makeEngine();
    engine2.restore(saves2.data!.game!);
    expect(engine2.snapshot()).toEqual(expected);
    expect(engine2.run?.shotsLeft).toBe(4);
    expect(saves2.profile.runsPlayed).toBe(1);
  });

  it('going back to the menu clears the saved game but keeps the profile', async () => {
    const store = new MemoryStore();
    const saves = new SaveManager({ store });
    const engine = makeEngine();
    const auto = attachAutosave(engine, saves);
    engine.startRun();
    engine.backToMenu();
    await auto.flush();
    expect(saves.data?.game).toBeNull();
    expect(saves.profile.runsPlayed).toBe(1);
  });

  it('a failing save emits save_failed instead of crashing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const store = new MemoryStore();
    store.set = async () => {
      throw new Error('quota');
    };
    const engine = makeEngine();
    const failed = vi.fn();
    engine.bus.on('save_failed', failed);
    const auto = attachAutosave(engine, new SaveManager({ store }));
    engine.startRun();
    await auto.flush();
    expect(failed).toHaveBeenCalled();
    expect(engine.phase).toBe('round_intro');
  });
});

it('migrates schema 2 from all IDs, keeps groups and rejects ambiguous or invalid resumptions', () => {
  const saves = new SaveManager({ store: new MemoryStore() });
  const snapshot = sampleSnapshot();
  const legacy = {
    ...snapshot,
    mode: 'duel',
    run: null,
    rulesState: { groups: { player: 'stripes', cpu: 'solids' } },
    shotCount: 6,
  };
  legacy.physics.balls.forEach((b) => (b.potted = b.id > 8));
  const parse = () =>
    saves.parse(
      JSON.stringify({
        schemaVersion: 2,
        engineVersion: '0.2.0',
        revision: 7,
        data: { savedAt: '2026', profile: emptyProfile(), game: legacy },
      }),
    );
  expect(parse()).toMatchObject({
    ok: true,
    envelope: {
      data: { game: { variant: 'eight', isBreak: false, rulesState: legacy.rulesState } },
    },
  });
  legacy.phase = 'cpu_turn';
  expect(parse().ok).toBe(false);
  legacy.phase = 'aiming';
  legacy.physics.balls.pop();
  expect(parse().ok).toBe(false);
});
