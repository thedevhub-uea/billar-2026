import { describe, expect, it } from 'vitest';
import { PHYSICS_TICK_RATE, type PhysicsEvent } from '@shared';
import { findComboShot } from '../../src/debug/graficos-demo/combo-search';
import { DemoPhysics, DEMO_TABLE } from '../../src/debug/graficos-demo/demo-physics';
import { GameEngine } from '../../src/engine/game-engine';
import { createMockPorts } from '../../src/engine/mocks';
import type { CinematicShot } from '../../src/cameras/camera-controller';
import type { PlaybackView, TimeScaleSink } from '../../src/render/contracts';
import { SlowMotionDirector } from '../../src/render/slow-motion-director';
import {
  SLOW_MOTION_RULES,
  comboSpeed,
  planSlowMotion,
  timeScaleAt,
} from '../../src/render/slow-motion-math';

const pot = (tick: number, ball: number, pocket = 0): PhysicsEvent => ({
  tick,
  type: 'ball_potted',
  ball,
  pocket,
});
const end = (tick: number): PhysicsEvent => ({ tick, type: 'shot_ended' });
const input = (events: PhysicsEvent[], objectBallsBefore = 15, chaosClear = false) => ({
  events,
  objectBallsBefore,
  pockets: DEMO_TABLE.pockets,
  chaosClear,
});

describe('comboSpeed (docs/04 §6)', () => {
  it('follows the rules table', () => {
    expect(comboSpeed(0)).toBe(1);
    expect(comboSpeed(1)).toBe(1);
    expect(comboSpeed(2)).toBe(0.5);
    expect(comboSpeed(3)).toBe(0.3);
    expect(comboSpeed(4)).toBe(0.2);
    expect(comboSpeed(7)).toBe(0.2);
  });

  it('has a configurable threshold', () => {
    expect(comboSpeed(2, { ...SLOW_MOTION_RULES, minCombo: 3 })).toBe(1);
    expect(comboSpeed(3, { ...SLOW_MOTION_RULES, minCombo: 3 })).toBe(0.3);
  });
});

describe('planSlowMotion', () => {
  it('plays a single ball (or nothing) at normal speed', () => {
    expect(planSlowMotion(input([end(300)]))).toBeNull();
    expect(planSlowMotion(input([pot(100, 3), end(300)]))).toBeNull();
  });

  it('does not count the cue ball as part of a combo', () => {
    expect(planSlowMotion(input([pot(100, 3), pot(120, 0), end(300)]))).toBeNull();
  });

  it('slows a double to 0.5× just before the balls drop', () => {
    const plan = planSlowMotion(input([pot(200, 3, 2), pot(230, 5, 2), end(400)]));
    expect(plan?.factor).toBe(0.5);
    expect(plan?.potted).toBe(2);
    expect(plan!.slowStartTick).toBeLessThan(200);
    expect(plan!.slowEndTick).toBeGreaterThan(230);
    expect(plan!.rampInTick).toBeLessThan(plan!.slowStartTick);
    expect(plan!.rampOutTick).toBeGreaterThan(plan!.slowEndTick);
    expect(plan?.focus).toEqual(DEMO_TABLE.pockets[2]!.center);
  });

  it('uses 0.2× for the last ball on the table, even if it is a single one', () => {
    const plan = planSlowMotion(input([pot(150, 8, 1), end(300)], 1));
    expect(plan?.factor).toBe(0.2);
    expect(plan?.reason).toBe('last_ball');
  });

  it('uses 0.1× for Chaos Clear when scoring predicts it', () => {
    const plan = planSlowMotion(input([pot(100, 1), pot(110, 2), end(300)], 15, true));
    expect(plan?.factor).toBe(0.1);
    expect(plan?.reason).toBe('chaos_clear');
  });

  it('never stays slowed more than 1.5 s of real time', () => {
    // 6 balls spread over 3 s of game time: at 0.2× that would be 15 s of real time.
    const events = [0, 1, 2, 3, 4, 5].map((i) => pot(100 + i * 70, i + 1, i % 6));
    const plan = planSlowMotion(input([...events, end(900)]))!;
    const realSeconds = (plan.slowEndTick - plan.slowStartTick) / PHYSICS_TICK_RATE / plan.factor;
    expect(realSeconds).toBeLessThanOrEqual(SLOW_MOTION_RULES.maxRealSeconds + 1e-9);
    // It keeps the decisive moment: the last ball.
    expect(plan.balls).toContain(6);
    expect(plan.slowEndTick).toBeGreaterThan(100 + 5 * 70);
  });

  it('frames several pockets when the balls drop in different ones', () => {
    const plan = planSlowMotion(input([pot(200, 3, 0), pot(210, 4, 2), end(400)]))!;
    expect(plan.focus.x).toBeCloseTo(0);
    expect(plan.keepInView).toBeCloseTo(DEMO_TABLE.width / 2);
  });

  it('is deterministic', () => {
    const events = [pot(200, 3, 2), pot(230, 5, 1), pot(240, 9, 1), end(400)];
    expect(planSlowMotion(input(events))).toEqual(planSlowMotion(input(events)));
  });
});

describe('timeScaleAt', () => {
  const plan = planSlowMotion(input([pot(400, 3), pot(420, 4), pot(430, 5), end(600)]))!;

  it('is 1 outside the plan and the factor inside the slow window', () => {
    expect(timeScaleAt(null, 100)).toBe(1);
    expect(timeScaleAt(plan, 0)).toBe(1);
    expect(timeScaleAt(plan, (plan.slowStartTick + plan.slowEndTick) / 2)).toBe(0.3);
    expect(timeScaleAt(plan, plan.rampOutTick + 1)).toBe(1);
  });

  it('ramps smoothly, without jumps', () => {
    let prev = timeScaleAt(plan, plan.rampInTick - 1);
    for (let t = plan.rampInTick - 1; t <= plan.rampOutTick + 1; t += 0.25) {
      const s = timeScaleAt(plan, t);
      expect(Math.abs(s - prev)).toBeLessThan(0.05);
      expect(s).toBeGreaterThanOrEqual(plan.factor - 1e-9);
      expect(s).toBeLessThanOrEqual(1);
      prev = s;
    }
  });
});

describe('SlowMotionDirector', () => {
  function fakes(playback: PlaybackView | null) {
    const game = { currentPlayback: playback };
    const speeds: number[] = [];
    const time: TimeScaleSink = {
      speed: 1,
      setTimeScale(f: number) {
        this.speed = f;
        speeds.push(f);
      },
    } as TimeScaleSink & { speed: number };
    const shots: (CinematicShot | 'end')[] = [];
    const camera = {
      beginCinematic: (s: CinematicShot) => shots.push(s),
      endCinematic: () => shots.push('end'),
    };
    return { game, time, camera, speeds, shots };
  }

  function playback(events: PhysicsEvent[], tick: number): PlaybackView {
    const physics = new DemoPhysics();
    const before = physics.createRack('t', 'run');
    return {
      shooter: 'player',
      shot: { angle: 0, power: 1, spin: { x: 0, y: 0 } },
      before,
      result: { events, finalState: before },
      tick,
      endTick: 600,
    };
  }

  it('slows down and moves the camera only around the combo, then restores', () => {
    const pb = playback([pot(300, 3, 5), pot(310, 4, 5), end(600)], 0) as { tick: number };
    const f = fakes(pb as PlaybackView);
    const director = new SlowMotionDirector(f.game, f.time, f.camera);
    director.update();
    expect(f.speeds).toEqual([]); // far from the pots: normal speed
    pb.tick = 300;
    director.update();
    expect(f.time.speed).toBe(0.5);
    expect(f.shots.at(-1)).toMatchObject({ focus: DEMO_TABLE.pockets[5]!.center });
    pb.tick = 599;
    director.update();
    expect(f.time.speed).toBe(1);
    expect(f.shots.at(-1)).toBe('end');
  });

  it('does nothing when disabled, and only the camera stays still with reduced motion', () => {
    const events = [pot(300, 3), pot(310, 4), end(600)];
    const off = fakes(playback(events, 300));
    new SlowMotionDirector(off.game, off.time, off.camera, { enabled: false }).update();
    expect(off.speeds).toEqual([]);
    expect(off.shots).toEqual([]);

    const calm = fakes(playback(events, 300));
    new SlowMotionDirector(calm.game, calm.time, calm.camera, { reducedMotion: true }).update();
    expect(calm.time.speed).toBe(0.5);
    expect(calm.shots).toEqual([]);
  });

  it('gives the speed back when the shot ends', () => {
    const f = fakes(playback([pot(300, 3), pot(310, 4), end(600)], 305));
    const director = new SlowMotionDirector(f.game, f.time, f.camera);
    director.update();
    expect(f.time.speed).toBeLessThan(1);
    f.game.currentPlayback = null;
    director.update();
    expect(f.time.speed).toBe(1);
  });
});

describe('slow motion never changes the result of a shot', () => {
  async function setup() {
    const physics = new DemoPhysics();
    const make = () => {
      const engine = new GameEngine({
        ports: { ...createMockPorts({ cpuDelayMs: 0 }), physics },
        createSeed: () => 'demo',
      });
      engine.startRun();
      engine.beginRound();
      return engine;
    };
    const probe = make();
    const found = await findComboShot(physics, structuredClone(probe.table!), 2, 120);
    if (!found) throw new Error('no combo shot found for the test rack');
    return { make, shot: found.shot };
  }

  function play(engine: GameEngine, withDirector: boolean, fps: number) {
    const events: string[] = [];
    engine.bus.on('ball_potted', (e) => events.push(`pot ${e.ball}@${e.tick}`));
    engine.bus.on('ball_collision', (e) => events.push(`hit ${e.a}-${e.b}@${e.tick}`));
    let slowmo = 0;
    engine.bus.on('slowmo', (e) => e.phase === 'start' && slowmo++);
    const director = withDirector
      ? new SlowMotionDirector(engine, engine, { beginCinematic() {}, endCinematic() {} })
      : null;
    engine.startCharging();
    engine.shoot(shotRef.current!);
    let frames = 0;
    while (engine.phase === 'playback' && frames++ < 100_000) {
      director?.update();
      engine.update(1 / fps);
    }
    return { events, table: structuredClone(engine.table), run: engine.run, slowmo, frames };
  }
  const shotRef: { current: Parameters<GameEngine['shoot']>[0] | null } = { current: null };

  it('same events, same final table and same score with and without slow motion', async () => {
    const { make, shot } = await setup();
    shotRef.current = shot;
    const normal = play(make(), false, 60);
    const slow = play(make(), true, 60);
    const slowAt30 = play(make(), true, 30);

    expect(slow.slowmo).toBeGreaterThan(0); // slow motion really happened...
    expect(slow.frames).toBeGreaterThan(normal.frames); // ...and took longer to watch
    expect(slow.events).toEqual(normal.events);
    expect(slow.table).toEqual(normal.table);
    expect(slow.run).toEqual(normal.run);
    expect(slowAt30.table).toEqual(normal.table);
  });
});
