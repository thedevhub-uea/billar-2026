/**
 * Fake implementations of every port so the engine, the save system and the UI can be
 * built and tested before the real physics/rules/scoring/run/CPU exist.
 *
 * They are intentionally simple and deterministic. Replace each one in src/main.ts
 * as soon as the owning group has a real implementation.
 */
import type {
  BallState,
  GameMode,
  PhysicsEvent,
  PhysicsState,
  RuleResult,
  RunState,
  ShotInput,
  ShotResult,
  TableGeometry,
} from '@shared';
import { ENGINE_VERSION } from '@shared';
import type {
  CpuPort,
  EnginePorts,
  PhysicsPort,
  RoundStatus,
  RulesPort,
  RunPort,
  ScoreOutput,
  ScoringPort,
} from '../ports';

/** Tiny seeded PRNG (mulberry32) so mocks are reproducible. */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const R = 0.028575; // ball radius (m), 57.15 mm balls

export const MOCK_TABLE: TableGeometry = {
  width: 2.24,
  height: 1.12,
  ballRadius: R,
  cushions: [],
  pockets: [
    { center: { x: -1.12, z: -0.56 }, radius: 0.06 },
    { center: { x: 0, z: -0.56 }, radius: 0.06 },
    { center: { x: 1.12, z: -0.56 }, radius: 0.06 },
    { center: { x: -1.12, z: 0.56 }, radius: 0.06 },
    { center: { x: 0, z: 0.56 }, radius: 0.06 },
    { center: { x: 1.12, z: 0.56 }, radius: 0.06 },
  ],
};

function ball(id: number, x: number, z: number): BallState {
  return { id, pos: { x, z }, v: { x: 0, z: 0 }, r: { x: 0, z: 0 }, sw: 0, potted: false };
}

export class MockPhysics implements PhysicsPort {
  createRack(_seed: string, mode: GameMode): PhysicsState {
    const count = mode === 'duel' ? 9 : 15;
    const balls: BallState[] = [ball(0, -0.56, 0)];
    let id = 1;
    for (let row = 0; row < 5 && id <= count; row++) {
      for (let i = 0; i <= row && id <= count; i++) {
        balls.push(ball(id++, 0.56 + row * R * 1.75, (i - row / 2) * R * 2.02));
      }
    }
    return { tick: 0, balls, table: MOCK_TABLE, engineVersion: ENGINE_VERSION };
  }

  /** Pots up to 3 balls depending on power, lowest numbers first. Full power scratches. */
  simulate(state: PhysicsState, shot: ShotInput): ShotResult {
    const next = structuredClone(state);
    const rand = seededRandom(`${state.tick}:${shot.angle.toFixed(4)}:${shot.power.toFixed(4)}`);
    const events: PhysicsEvent[] = [];
    let tick = state.tick;
    const remaining = next.balls.filter((b) => b.id !== 0 && !b.potted).sort((a, b) => a.id - b.id);
    const first = remaining[0];
    if (first) {
      tick += 30;
      events.push({ tick, type: 'ball_collision', a: 0, b: first.id, speed: 2 * shot.power });
    }
    const toPot = Math.min(remaining.length, Math.floor(shot.power * 3.4 * rand() + shot.power));
    for (let i = 0; i < toPot; i++) {
      const target = remaining[i];
      if (!target) break;
      tick += 20;
      events.push({ tick, type: 'cushion_hit', ball: target.id, speed: 1.2 });
      tick += 15;
      events.push({ tick, type: 'ball_potted', ball: target.id, pocket: (target.id + i) % 6 });
      target.potted = true;
    }
    if (shot.power >= 0.98) {
      tick += 25;
      events.push({ tick, type: 'ball_potted', ball: 0, pocket: 1 });
      const cue = next.balls.find((b) => b.id === 0);
      if (cue) cue.potted = true;
    }
    tick += 40;
    events.push({ tick, type: 'shot_ended' });
    next.tick = tick;
    return { events, finalState: next };
  }
}

export class MockRules implements RulesPort {
  evaluate({ events, after, shooter, mode }: Parameters<RulesPort['evaluate']>[0]): RuleResult {
    const potted = events.filter((e) => e.type === 'ball_potted');
    const scratch = potted.some((e) => e.ball === 0);
    const objectPotted = potted.some((e) => e.ball !== 0);
    const noContact = !events.some((e) => e.type === 'ball_collision');
    const foul = scratch ? 'scratch' : noContact ? 'no_contact' : null;
    const allDown = after.balls.every((b) => b.id === 0 || b.potted);
    const result: RuleResult = {
      foul,
      keepsTurn: objectPotted && !foul,
      ballInHand: foul !== null,
    };
    if (mode === 'duel' && allDown)
      result.winner = foul ? (shooter === 'player' ? 'cpu' : 'player') : shooter;
    return result;
  }
}

export class MockScoring implements ScoringPort {
  score({ events, run, rule }: Parameters<ScoringPort['score']>[0]): ScoreOutput {
    const potted = events.flatMap((e) =>
      e.type === 'ball_potted' && e.ball !== 0 ? [e.ball] : [],
    );
    const perBall = potted.map((b) => ({ ball: b, base: 10 + b, cushions: 0, orderFactor: 1 }));
    const simultaneous = Math.max(1, potted.length);
    const base = perBall.reduce((sum, p) => sum + p.base, 0);
    const streak = rule.foul
      ? { last: null, k: 0 }
      : { last: potted.at(-1) ?? run.streak.last, k: run.streak.k + potted.length };
    return {
      breakdown: {
        perBall,
        simultaneous,
        abilityMultipliers: [],
        chaosClear: false,
        total: base * simultaneous,
      },
      streak,
    };
  }
}

export class MockRun implements RunPort {
  createRun(seed: string): RunState {
    return {
      seed,
      round: 1,
      shotsLeft: 5,
      score: 0,
      target: 60,
      coins: 0,
      streak: { last: null, k: 0 },
      amulets: [],
      cards: [],
      rackSpecials: {},
    };
  }

  applyShot(run: RunState, score: ScoreOutput): RunState {
    return {
      ...run,
      shotsLeft: run.shotsLeft - 1,
      score: run.score + score.breakdown.total,
      streak: score.streak,
    };
  }

  roundStatus(run: RunState): RoundStatus {
    if (run.score >= run.target) return 'won';
    return run.shotsLeft <= 0 ? 'lost' : 'playing';
  }

  grantRoundReward(run: RunState): RunState {
    return { ...run, coins: run.coins + 3 + run.shotsLeft };
  }

  startNextRound(run: RunState): RunState {
    const round = run.round + 1;
    return { ...run, round, score: 0, shotsLeft: 5, target: Math.round(60 * 1.5 ** (round - 1)) };
  }
}

export class MockCpu implements CpuPort {
  constructor(private readonly delayMs = 400) {}

  async chooseShot(state: PhysicsState): Promise<ShotInput> {
    const rand = seededRandom(`cpu:${state.tick}`);
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    return { angle: rand() * Math.PI * 2, power: 0.4 + rand() * 0.4, spin: { x: 0, y: 0 } };
  }
}

export function createMockPorts(options: { cpuDelayMs?: number } = {}): EnginePorts {
  return {
    physics: new MockPhysics(),
    rules: new MockRules(),
    scoring: new MockScoring(),
    run: new MockRun(),
    cpu: new MockCpu(options.cpuDelayMs),
  };
}
