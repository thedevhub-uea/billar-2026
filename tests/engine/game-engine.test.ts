import { describe, expect, it, vi } from 'vitest';
import type { GameEventName, PhysicsEvent, PhysicsState, ShotInput } from '@shared';
import { GameEngine } from '../../src/engine/game-engine';
import { createMockPorts } from '../../src/engine/mocks';
import type { EnginePorts } from '../../src/engine/ports';
import { createGameRules } from '../../src/rules';

const SOFT: ShotInput = { angle: 0, power: 0.1, spin: { x: 0, y: 0 } };
const HARD: ShotInput = { angle: 0, power: 0.9, spin: { x: 0, y: 0 } };
const SCRATCH: ShotInput = { angle: 0, power: 1, spin: { x: 0, y: 0 } };

function setup(overrides: Partial<EnginePorts> = {}) {
  const ports = { ...createMockPorts({ cpuDelayMs: 0 }), ...overrides };
  const engine = new GameEngine({ ports, createSeed: () => 'test-seed' });
  const events: GameEventName[] = [];
  engine.bus.onAny((name) => events.push(name));
  return { engine, ports, events };
}

function playShot(engine: GameEngine, shot: ShotInput) {
  engine.startCharging();
  engine.shoot(shot);
  // Advance frame by frame like the browser would, at 60 FPS.
  for (let i = 0; i < 1000 && engine.phase === 'playback'; i++) engine.update(1 / 60);
}

describe('GameEngine — run mode', () => {
  it('goes menu -> round_intro -> aiming', () => {
    const { engine } = setup();
    expect(engine.phase).toBe('menu');
    engine.startRun();
    expect(engine.phase).toBe('round_intro');
    expect(engine.run?.seed).toBe('test-seed');
    engine.beginRound();
    expect(engine.phase).toBe('aiming');
  });

  it('plays back a shot over time and emits physics events in order', () => {
    const { engine, events } = setup();
    engine.startRun();
    engine.beginRound();
    engine.startCharging();
    engine.shoot(HARD);
    expect(engine.phase).toBe('playback');
    expect(events).toContain('shot_started');
    expect(events).not.toContain('shot_ended');

    engine.update(1 / 60);
    expect(engine.phase).toBe('playback'); // not finished after one frame

    for (let i = 0; i < 500 && engine.phase === 'playback'; i++) engine.update(1 / 60);
    const shotEnded = events.indexOf('shot_ended');
    const scored = events.indexOf('score_computed');
    expect(shotEnded).toBeGreaterThan(-1);
    expect(scored).toBeGreaterThan(shotEnded);
    expect(engine.run?.shotsLeft).toBe(4);
  });

  it('slow motion makes playback take longer', () => {
    const countFrames = (scale: number) => {
      const { engine } = setup();
      engine.startRun();
      engine.beginRound();
      engine.startCharging();
      engine.shoot(HARD);
      engine.setTimeScale(scale);
      let frames = 0;
      while (engine.phase === 'playback' && frames < 10_000) {
        engine.update(1 / 60);
        frames++;
      }
      return frames;
    };
    expect(countFrames(0.25)).toBeGreaterThan(countFrames(1) * 3);
  });

  it('skipPlayback() emits all pending events and evaluates', () => {
    const { engine, events } = setup();
    engine.startRun();
    engine.beginRound();
    engine.startCharging();
    engine.shoot(HARD);
    engine.skipPlayback();
    expect(events).toContain('shot_ended');
    expect(['aiming', 'round_end', 'game_over']).toContain(engine.phase);
  });

  it('a scratch gives ball in hand (placing) and placing puts the cue back', () => {
    const { engine, events } = setup();
    engine.startRun();
    engine.beginRound();
    playShot(engine, SCRATCH);
    expect(events).toContain('foul');
    expect(engine.phase).toBe('placing');
    engine.placeCueBall({ x: -0.5, z: 0.1 });
    expect(engine.phase).toBe('aiming');
    const cue = engine.table?.balls.find((b) => b.id === 0);
    expect(cue?.potted).toBe(false);
    expect(cue?.pos).toEqual({ x: -0.5, z: 0.1 });
  });

  it('losing all shots ends the game', () => {
    const { engine, events } = setup();
    engine.startRun();
    engine.beginRound();
    for (let i = 0; i < 5; i++) playShot(engine, SOFT);
    expect(engine.phase).toBe('game_over');
    expect(events).toContain('round_lost');
  });

  it('winning a round goes through round_end -> reward -> shop -> next round', () => {
    const { engine, events } = setup();
    engine.startRun();
    engine.beginRound();
    for (let i = 0; i < 5 && engine.phase === 'aiming'; i++) playShot(engine, HARD);
    expect(engine.phase).toBe('round_end');
    expect(events).toContain('round_won');

    engine.continueAfterRound();
    expect(engine.phase).toBe('reward');
    expect(events).toContain('coins_changed');
    expect(engine.run!.coins).toBeGreaterThan(0);

    engine.finishReward();
    engine.updateRun((run) => ({ ...run, coins: run.coins - 1, amulets: ['lucky'] }));
    expect(engine.run?.amulets).toEqual(['lucky']);

    engine.leaveShop();
    expect(engine.phase).toBe('round_intro');
    expect(engine.run?.round).toBe(2);
    expect(engine.run?.score).toBe(0);
  });

  it('refuses actions in the wrong phase', () => {
    const { engine } = setup();
    expect(() => engine.shoot(HARD)).toThrow(/not allowed/);
    engine.startRun();
    expect(() => engine.updateRun((r) => r)).toThrow(/not allowed/);
  });

  it('does not mutate the table if physics throws', () => {
    const { engine } = setup({
      physics: {
        ...createMockPorts().physics,
        createRack: createMockPorts().physics.createRack,
        simulate: () => {
          throw new Error('physics bug');
        },
      },
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    engine.startRun();
    engine.beginRound();
    engine.startCharging();
    expect(() => engine.shoot(HARD)).toThrow('physics bug');
    expect(engine.phase).toBe('aiming');
  });
});

describe('GameEngine — duel mode', () => {
  it('passes the turn to the CPU on a miss and back to the player', async () => {
    const missRules = {
      evaluate: ({ state }: Parameters<EnginePorts['rules']['evaluate']>[0]) => ({
        result: { foul: null, keepsTurn: false, ballInHand: false },
        nextState: state,
      }),
      getLegalTargets: () => [1],
    };
    const { engine } = setup({ rules: missRules });
    engine.startDuel('easy');
    engine.beginRound();
    expect(engine.phase).toBe('placing'); // break with ball in hand
    engine.placeCueBall({ x: -0.6, z: 0 });
    playShot(engine, SOFT);
    expect(engine.phase).toBe('cpu_turn');
    expect(engine.turn).toBe('cpu');

    await vi.waitFor(() => expect(engine.phase).toBe('playback'));
    engine.skipPlayback();
    expect(engine.phase).toBe('aiming');
    expect(engine.turn).toBe('player');
  });

  it('ends with a winner', () => {
    const winRules = {
      evaluate: ({ state }: Parameters<EnginePorts['rules']['evaluate']>[0]) => ({
        result: { foul: null, keepsTurn: true, ballInHand: false, winner: 'player' as const },
        nextState: state,
      }),
      getLegalTargets: () => [1],
    };
    const { engine } = setup({ rules: winRules });
    engine.startDuel('normal');
    engine.beginRound();
    engine.placeCueBall({ x: -0.6, z: 0 });
    playShot(engine, HARD);
    expect(engine.phase).toBe('game_over');
    expect(engine.winner).toBe('player');
    engine.backToMenu();
    expect(engine.phase).toBe('menu');
  });
});

describe('GameEngine — snapshots', () => {
  it('persists rule groups through snapshots and restore', () => {
    const mocks = createMockPorts({ cpuDelayMs: 0 });
    const physics: EnginePorts['physics'] = {
      createRack: mocks.physics.createRack.bind(mocks.physics),
      placeCueBall: mocks.physics.placeCueBall.bind(mocks.physics),
      simulate(state: PhysicsState) {
        const finalState = structuredClone(state);
        finalState.balls.find((ball) => ball.id === 1)!.potted = true;
        const events: PhysicsEvent[] = [
          { tick: 1, type: 'ball_collision', a: 0, b: 1, speed: 1 },
          { tick: 2, type: 'ball_potted', ball: 1, pocket: 0 },
          { tick: 3, type: 'shot_ended' },
        ];
        return { events, finalState };
      },
    };
    const ports = { ...mocks, physics, rules: createGameRules() };
    const first = new GameEngine({ ports, createSeed: () => 'groups' });
    first.startDuel('normal', undefined, 'eight');
    first.beginRound();
    first.placeCueBall({ x: -0.5, z: 0 });
    first.startCharging();
    first.shoot(SOFT);
    first.skipPlayback();
    expect(first.rulesState?.groups).toEqual({ player: 'solids', cpu: 'stripes' });
    const snapshot = first.snapshot()!;

    const restored = new GameEngine({ ports, createSeed: () => 'groups' });
    restored.restore(snapshot);
    expect(restored.rulesState).toEqual(first.rulesState);
  });

  it('pauses on an eight potted during the break without declaring a winner', () => {
    const mocks = createMockPorts({ cpuDelayMs: 0 });
    const physics: EnginePorts['physics'] = {
      createRack: mocks.physics.createRack.bind(mocks.physics),
      placeCueBall: mocks.physics.placeCueBall.bind(mocks.physics),
      simulate(state: PhysicsState) {
        const finalState = structuredClone(state);
        finalState.balls.find((ball) => ball.id === 8)!.potted = true;
        return {
          events: [
            { tick: 1, type: 'ball_collision', a: 0, b: 8, speed: 1 },
            { tick: 2, type: 'ball_potted', ball: 8, pocket: 0 },
            { tick: 3, type: 'shot_ended' },
          ],
          finalState,
        };
      },
    };
    const engine = new GameEngine({ ports: { ...mocks, physics, rules: createGameRules() } });
    engine.startDuel('normal', undefined, 'eight');
    engine.beginRound();
    engine.placeCueBall({ x: -0.5, z: 0 });
    engine.startCharging();
    engine.shoot(SOFT);
    engine.skipPlayback();
    expect(engine.phase).toBe('evaluating');
    expect(engine.winner).toBeNull();
    expect(engine.pendingRuleDecision).toBe('eight_on_break');
    expect(engine.pendingRuleOutcome?.foul).toBeNull();
  });

  it('restoring a snapshot continues exactly where it was', () => {
    const a = setup().engine;
    a.startRun();
    a.beginRound();
    playShot(a, HARD);
    const snap = a.snapshot();
    expect(snap).not.toBeNull();

    const { engine: b, events } = setup();
    b.restore(JSON.parse(JSON.stringify(snap)));
    expect(events).toContain('game_loaded');
    expect(b.phase).toBe(a.phase);
    expect(b.run).toEqual(a.run);
    expect(b.table).toEqual(a.table);
  });

  it('mid-shot snapshot returns the state before the shot', () => {
    const { engine } = setup();
    engine.startRun();
    engine.beginRound();
    const before = engine.snapshot();
    engine.startCharging();
    expect(engine.snapshot()?.phase).toBe('aiming');
    engine.shoot(HARD);
    expect(engine.snapshot()).toEqual(before);
  });

  it('returns null in the menu and rejects non-resumable phases', () => {
    const { engine } = setup();
    expect(engine.snapshot()).toBeNull();
    engine.startRun();
    const snap = engine.snapshot()!;
    expect(() => engine.restore({ ...snap, phase: 'playback' })).toThrow();
  });
});

it('commits async shots once and ignores replies from a restored session', async () => {
  const physics = createMockPorts().physics;
  physics.simulateAsync = async (state, shot) => physics.simulate(state, shot);
  const { engine, events } = setup({ physics });
  engine.startRun();
  engine.beginRound();
  const save = engine.snapshot()!;
  engine.startCharging();
  engine.shoot(HARD);
  expect(engine.phase).toBe('simulating');
  expect(engine.snapshot()).toEqual(save);
  engine.restore(save);
  await Promise.resolve();
  expect(events).not.toContain('shot_started');
  engine.startCharging();
  engine.shoot(HARD);
  await Promise.resolve();
  expect(engine.phase).toBe('playback');
  expect(events.filter((e) => e === 'shot_started')).toHaveLength(1);
});
