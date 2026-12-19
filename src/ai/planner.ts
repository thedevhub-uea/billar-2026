import type { BallId, PhysicsState, ShotInput, Vec2 } from '@shared';
import type { PhysicsPort, RulesPort } from '../engine/ports';
import type { CpuDecisionContext, CpuDecision, ExecutableCpuAction } from './types';

import { scoreShot } from '../scoring';
interface Candidate {
  action: ExecutableCpuAction;
  state: PhysicsState;
  priority: number;
}

const BALL_DIAMETER_FACTOR = 2.03;

function randomFromSeed(seed: string): () => number {
  let value = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) value = Math.imul(value ^ seed.charCodeAt(i), 0x01000193);
  let state = value >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let next = state;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function pointSegmentDistance(point: Vec2, start: Vec2, end: Vec2): number {
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const length2 = dx * dx + dz * dz;
  if (length2 === 0) return dist(point, start);
  const t = Math.max(
    0,
    Math.min(1, ((point.x - start.x) * dx + (point.z - start.z) * dz) / length2),
  );
  return dist(point, { x: start.x + t * dx, z: start.z + t * dz });
}

function segmentClear(state: PhysicsState, start: Vec2, end: Vec2, ignore: Set<BallId>): boolean {
  const clearance = state.table.ballRadius * BALL_DIAMETER_FACTOR;
  return state.balls.every(
    (ball) =>
      ball.potted || ignore.has(ball.id) || pointSegmentDistance(ball.pos, start, end) >= clearance,
  );
}

function legalPlacementPoints(state: PhysicsState): Vec2[] {
  const { width, height, ballRadius } = state.table;
  const points: Vec2[] = [];
  const columns = 9;
  const rows = 5;
  const centerOut = (length: number) => [
    Math.floor(length / 2),
    ...Array.from({ length: length - 1 }, (_, index) => index).sort(
      (a, b) => Math.abs(a - Math.floor(length / 2)) - Math.abs(b - Math.floor(length / 2)),
    ),
  ];
  for (const row of centerOut(rows)) {
    for (const column of centerOut(columns)) {
      points.push({
        x: -width / 2 + ballRadius * 2.2 + (column / (columns - 1)) * (width - ballRadius * 4.4),
        z: -height / 2 + ballRadius * 2.2 + (row / (rows - 1)) * (height - ballRadius * 4.4),
      });
    }
  }
  return points;
}

function placeForContext(
  context: CpuDecisionContext,
  physics: PhysicsPort,
): { state: PhysicsState; pos?: Vec2 }[] {
  if (!context.ballInHand) return [{ state: structuredClone(context.state) }];
  const placements: { state: PhysicsState; pos: Vec2 }[] = [];
  for (const pos of legalPlacementPoints(context.state)) {
    try {
      placements.push({ state: physics.placeCueBall(context.state, pos, context.isBreak), pos });
    } catch {
      // Invalid spots are deliberately skipped; the physics adapter is the authority.
    }
    if (placements.length >= 12) break;
  }
  return placements;
}

function fallbackFor(context: CpuDecisionContext, physics: PhysicsPort): CpuDecision {
  if (context.legalTargetBalls.length === 0) throw new Error('No legal target balls are available');
  const placements = placeForContext(context, physics);
  if (placements.length === 0)
    throw new Error('No physically valid cue-ball placement is available');
  const objectBalls = context.state.balls;
  for (const placement of placements) {
    const cue = placement.state.balls.find((ball) => ball.id === 0);
    if (!cue || cue.potted) continue;
    const targets = context.legalTargetBalls
      .map((id) => objectBalls.find((ball) => ball.id === id))
      .filter((ball): ball is NonNullable<typeof ball> => Boolean(ball && !ball.potted))
      .sort((a, b) => dist(cue.pos, a.pos) - dist(cue.pos, b.pos));
    for (const target of targets) {
      if (!target) continue;
      const direction = { x: target.pos.x - cue.pos.x, z: target.pos.z - cue.pos.z };
      const angle = Math.atan2(direction.z, direction.x);
      const shot: ShotInput = { angle, power: 0.45, spin: { x: 0, y: 0 } };
      const action: ExecutableCpuAction = context.ballInHand
        ? { kind: 'place-and-shot', cuePos: placement.pos, shot }
        : { kind: 'shot', shot };
      return { action, validation: 'executable', score: null };
    }
  }
  throw new Error('No executable shot can be formed from the available targets');
}

function candidates(context: CpuDecisionContext, physics: PhysicsPort): Candidate[] {
  const placements = placeForContext(context, physics);
  const random = randomFromSeed(context.seed);
  const aimError = aimErrorSpread(context.difficulty);
  const powers = context.isBreak
    ? [0.84, 0.93, 0.98]
    : context.difficulty === 'easy'
      ? [0.42, 0.62]
      : context.difficulty === 'normal'
        ? [0.35, 0.52, 0.7]
        : [0.3, 0.45, 0.62, 0.78];
  const spins = context.isBreak
    ? [{ x: 0, y: 0 }]
    : context.difficulty === 'hard'
      ? [
          { x: 0, y: 0 },
          { x: 0, y: 0.35 },
          { x: 0, y: -0.3 },
        ]
      : [
          { x: 0, y: 0 },
          { x: 0, y: 0.2 },
        ];
  const output: Candidate[] = [];
  for (const placement of placements) {
    const cue = placement.state.balls.find((ball) => ball.id === 0);
    if (!cue || cue.potted) continue;
    for (const targetId of context.legalTargetBalls) {
      const target = placement.state.balls.find((ball) => ball.id === targetId);
      if (!target || target.potted) continue;
      const dxCue = target.pos.x - cue.pos.x,
        dzCue = target.pos.z - cue.pos.z;
      const direct = Math.atan2(dzCue, dxCue);
      const visible = segmentClear(placement.state, cue.pos, target.pos, new Set([0, target.id]));
      const add = (angle: number, power: number, spin: ShotInput['spin'], priority: number) => {
        const shot = {
          angle: angle + (random() * 2 - 1) * aimError * (context.isBreak ? 0.12 : 1),
          power,
          spin,
        };
        const action: ExecutableCpuAction = context.ballInHand
          ? { kind: 'place-and-shot', cuePos: placement.pos, shot }
          : { kind: 'shot', shot };
        output.push({ action, state: placement.state, priority });
      };
      if (context.isBreak) {
        for (const power of powers)
          add(
            direct,
            power,
            spins[0]!,
            Math.abs(target.pos.z) + target.pos.x + dist(cue.pos, target.pos) * 0.01,
          );
        continue;
      }
      add(direct, 0.57, spins[0]!, visible ? 5 + dist(cue.pos, target.pos) : 12);
      if (!visible && context.difficulty !== 'easy') {
        const { height, width, ballRadius: r } = placement.state.table;
        for (const side of [-1, 1]) {
          add(
            Math.atan2(side * (height - 2 * r) - target.pos.z - cue.pos.z, dxCue),
            0.65,
            spins[0]!,
            9,
          );
          add(
            Math.atan2(dzCue, side * (width - 2 * r) - target.pos.x - cue.pos.x),
            0.65,
            spins[0]!,
            9,
          );
        }
      }
      for (let pocketIndex = 0; pocketIndex < placement.state.table.pockets.length; pocketIndex++) {
        const pocket = placement.state.table.pockets[pocketIndex];
        if (!pocket) continue;
        const dx = pocket.center.x - target.pos.x;
        const dz = pocket.center.z - target.pos.z;
        const length = Math.hypot(dx, dz);
        if (length < 1e-8) continue;
        const ux = dx / length;
        const uz = dz / length;
        const ghost = {
          x: target.pos.x - ux * placement.state.table.ballRadius * BALL_DIAMETER_FACTOR,
          z: target.pos.z - uz * placement.state.table.ballRadius * BALL_DIAMETER_FACTOR,
        };
        if (!segmentClear(placement.state, target.pos, pocket.center, new Set([0, target.id])))
          continue;
        if (!segmentClear(placement.state, cue.pos, ghost, new Set([0, target.id]))) continue;
        const angle = Math.atan2(ghost.z - cue.pos.z, ghost.x - cue.pos.x);
        const alignment = Math.cos(angle) * ux + Math.sin(angle) * uz;
        if (alignment < 0.24) continue;
        const path = length + dist(cue.pos, ghost);
        for (const [pi, power] of powers.entries()) {
          for (const [si, spin] of spins.entries()) {
            const ideal = 0.36 + 0.07 * path + (1 - alignment) * 0.2;
            add(
              angle,
              power,
              spin,
              1 - alignment + path * 0.18 + Math.abs(power - ideal) * 1.6 + si * 0.18 + pi * 0.01,
            );
          }
        }
      }
    }
  }
  return output.sort((a, b) => a.priority - b.priority);
}

function evaluateCandidate(
  context: CpuDecisionContext,
  physics: PhysicsPort,
  rules: RulesPort,
  candidate: Candidate,
): CpuDecision {
  const shotResult = physics.simulate(candidate.state, candidate.action.shot);
  if (!Array.isArray(shotResult.events) || !shotResult.finalState?.balls)
    throw new Error('Physics returned an invalid shot result');
  const rule = rules.evaluate({
    mode: 'duel',
    variant: context.variant,
    style: context.style,
    shooter: context.shooter,
    isBreak: context.isBreak,
    state: context.rules,
    events: shotResult.events,
    before: candidate.state,
    after: shotResult.finalState,
  });
  const scoredIds = new Set(
    shotResult.events.flatMap((event) => (event.type === 'ball_potted' ? [event.ball] : [])),
  );
  let score = rule.result.winner === context.shooter ? 100_000 : rule.result.winner ? -100_000 : 0;
  if (rule.pendingDecision) score -= 10_000;
  if (rule.result.foul) score -= rule.result.foul === 'scratch' ? 12_000 : 8_000;
  if (context.style === 'chaos') {
    score +=
      scoreShot({
        before: candidate.state,
        after: shotResult.finalState,
        events: shotResult.events,
        rule: rule.result,
        run: { streak: context.streak ?? { last: null, k: 0 } },
      }).breakdown.total * 10;
  } else
    for (const id of scoredIds) {
      if (!id) continue;
      if (context.variant === 'nine' || context.legalTargetBalls.includes(id)) score += 1000;
      else score -= id === 8 ? 5000 : 250;
    }
  const cue = shotResult.finalState.balls.find((ball) => ball.id === 0);
  if (!cue || cue.potted) score -= 15_000;
  else {
    if (context.difficulty === 'hard' && !rule.result.winner) {
      const next =
        context.style !== 'chaos' && rule.result.keepsTurn
          ? context.shooter
          : context.shooter === 'cpu'
            ? 'player'
            : 'cpu';
      const table = shotResult.finalState;
      const ids = rules.getLegalTargets({
        state: rule.nextState,
        table,
        shooter: next,
        variant: context.variant,
        style: context.style,
      });
      const opportunities = table.balls
        .filter(
          (b) => ids.includes(b.id) && segmentClear(table, cue.pos, b.pos, new Set([0, b.id])),
        )
        .map((b) => 150 - 50 * dist(cue.pos, b.pos));
      score += (next === context.shooter ? 1 : -1) * Math.max(0, ...opportunities);
    }
  }
  return {
    action: candidate.action,
    validation: rule.pendingDecision
      ? 'simulated'
      : rule.result.foul === null
        ? 'rules-legal'
        : 'simulated',
    score,
  };
}

export function chooseFallback(context: CpuDecisionContext, physics: PhysicsPort): CpuDecision {
  return fallbackFor(context, physics);
}

export function aimErrorSpread(level: CpuDecisionContext['difficulty']): number {
  return level === 'easy' ? 0.065 : level === 'normal' ? 0.018 : 0.003;
}

export function searchCpuDecision(
  context: CpuDecisionContext,
  physics: PhysicsPort,
  rules: RulesPort,
  onFallbackReady?: (decision: CpuDecision) => void,
  onCandidateSimulated?: () => void,
  timeBudgetMs = 1_650,
): CpuDecision {
  const started = performance.now();
  const fallback = fallbackFor(context, physics);
  onFallbackReady?.(fallback);
  const options = candidates(context, physics);
  if (options.length === 0) return fallback;
  const limit = { easy: 3, normal: 9, hard: 18 }[context.difficulty];
  let best: CpuDecision | null = null;
  for (const candidate of options.slice(0, limit)) {
    if (performance.now() - started >= timeBudgetMs) break;
    try {
      const decision = evaluateCandidate(context, physics, rules, candidate);
      onCandidateSimulated?.();
      const rank = (d: CpuDecision) =>
        (d.score ?? -Infinity) + (d.validation === 'rules-legal' ? 20000 : 0);
      if (!best || rank(decision) > rank(best)) {
        best = decision;
        onFallbackReady?.(best);
        if ((best.score ?? 0) > 50000) break;
      }
    } catch {
      // A broken candidate does not invalidate previously evaluated actions.
    }
  }
  return best ?? fallback;
}
