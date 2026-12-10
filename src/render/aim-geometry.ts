/**
 * Geometry of the aim guides. Pure TypeScript (no Three.js), used ONLY for drawing.
 *
 * It is an approximation (straight lines, rectangular cushions, the "90° rule" for the
 * cue ball after contact, a simple bend for follow/draw). When physics offers an exact
 * prediction (`AimPredictor` in contracts.ts) the guide can use that instead.
 */
import type { BallId, Vec2 } from '@shared';

export type GuideLevel = 'easy' | 'normal' | 'hard';

export interface GuideStyle {
  /** 'contact' = up to the first hit, 'short' = only `shortLength` metres, 'none'. */
  cueLine: 'contact' | 'short' | 'none';
  shortLength: number;
  /** Ghost ball where the cue ball touches the object ball. */
  ghostBall: boolean;
  /** Length of the object ball direction line (0 = not drawn). */
  objectLine: number;
  /** Length of the cue ball line after contact (0 = not drawn). */
  cueAfterLine: number;
  /** How many cushion bounces of the cue ball are drawn before the first ball. */
  cushionBounces: number;
}

const NONE: GuideStyle = {
  cueLine: 'none',
  shortLength: 0,
  ghostBall: false,
  objectLine: 0,
  cueAfterLine: 0,
  cushionBounces: 0,
};

/** As agreed in docs/04 section 5 and RF-14/15/16 (the default). */
export const GUIDE_PRESETS: Readonly<Record<GuideLevel, GuideStyle>> = {
  easy: {
    cueLine: 'contact',
    shortLength: 0,
    ghostBall: true,
    objectLine: 0.4,
    cueAfterLine: 0.3,
    cushionBounces: 1,
  },
  normal: { ...NONE, cueLine: 'contact' },
  hard: NONE,
};

/** Variant with a bit more help in normal and hard (optional, see docs/graficos.md). */
export const GUIDE_PRESETS_ASSISTED: Readonly<Record<GuideLevel, GuideStyle>> = {
  easy: GUIDE_PRESETS.easy,
  normal: { ...NONE, cueLine: 'contact', objectLine: 0.14 },
  hard: { ...NONE, cueLine: 'short', shortLength: 0.25 },
};

export interface AimScene {
  cue: Vec2;
  /** Object balls still on the table (the cue ball excluded). */
  balls: readonly { id: BallId; x: number; z: number }[];
  width: number;
  height: number;
  radius: number;
  pockets: readonly { center: Vec2; radius: number }[];
}

export type Hit =
  | { kind: 'ball'; t: number; point: Vec2; ball: BallId; ballPos: Vec2 }
  | { kind: 'cushion'; t: number; point: Vec2; normal: Vec2 }
  | { kind: 'pocket'; t: number; point: Vec2; pocket: number }
  | { kind: 'none'; t: number; point: Vec2 };

const EPS = 1e-9;

/** First thing a ball of radius `scene.radius` travelling from `origin` along `dir` meets. */
export function castBall(origin: Vec2, dir: Vec2, scene: AimScene, maxT = 10): Hit {
  const R = scene.radius;
  let best: Hit = { kind: 'none', t: maxT, point: along(origin, dir, maxT) };

  for (const b of scene.balls) {
    const t = rayCircle(origin, dir, { x: b.x, z: b.z }, 2 * R);
    if (t !== null && t < best.t) {
      best = {
        kind: 'ball',
        t,
        point: along(origin, dir, t),
        ball: b.id,
        ballPos: { x: b.x, z: b.z },
      };
    }
  }

  const halfW = scene.width / 2 - R;
  const halfH = scene.height / 2 - R;
  const walls: [number, number, Vec2][] = [];
  if (dir.x > EPS) walls.push([(halfW - origin.x) / dir.x, 0, { x: -1, z: 0 }]);
  if (dir.x < -EPS) walls.push([(-halfW - origin.x) / dir.x, 0, { x: 1, z: 0 }]);
  if (dir.z > EPS) walls.push([(halfH - origin.z) / dir.z, 0, { x: 0, z: -1 }]);
  if (dir.z < -EPS) walls.push([(-halfH - origin.z) / dir.z, 0, { x: 0, z: 1 }]);
  for (const [t, , normal] of walls) {
    if (t > EPS && t < best.t) best = { kind: 'cushion', t, point: along(origin, dir, t), normal };
  }

  // A ball whose centre enters the pocket circle drops (same rule as the demo physics).
  scene.pockets.forEach((pocket, i) => {
    const t = rayCircle(origin, dir, pocket.center, pocket.radius);
    if (t !== null && t <= best.t + EPS)
      best = { kind: 'pocket', t, point: along(origin, dir, t), pocket: i };
  });
  // Reaching the cushion inside a pocket mouth also means the pocket, not a bounce.
  if (best.kind === 'cushion') {
    const at = best.point;
    const i = scene.pockets.findIndex(
      (p) => Math.hypot(at.x - p.center.x, at.z - p.center.z) < p.radius + R,
    );
    if (i >= 0) best = { kind: 'pocket', t: best.t, point: at, pocket: i };
  }
  return best;
}

/** Smallest t > 0 where |origin + t·dir − centre| = radius (dir must be unit length). */
export function rayCircle(origin: Vec2, dir: Vec2, centre: Vec2, radius: number): number | null {
  const ox = origin.x - centre.x;
  const oz = origin.z - centre.z;
  const b = ox * dir.x + oz * dir.z;
  const c = ox * ox + oz * oz - radius * radius;
  if (c <= 0) return null; // starting inside: ignore (touching balls, ball in hand)
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  return t > EPS ? t : null;
}

export function reflect(dir: Vec2, normal: Vec2): Vec2 {
  const d = dir.x * normal.x + dir.z * normal.z;
  return { x: dir.x - 2 * d * normal.x, z: dir.z - 2 * d * normal.z };
}

/** Direction the object ball takes: from the cue ball centre at contact to the object centre. */
export function objectBallDirection(contact: Vec2, ballPos: Vec2): Vec2 {
  return normalize({ x: ballPos.x - contact.x, z: ballPos.z - contact.z });
}

/**
 * Cue ball direction right after contact. Without spin it leaves along the tangent line
 * (90° rule); follow (spin.y > 0) bends it forwards, draw (spin.y < 0) backwards.
 * The length of the result (0..1) says how much speed it keeps; 0 = it stops (stun).
 */
export function cueBallAfterContact(dir: Vec2, objectDir: Vec2, spinY: number): Vec2 {
  const along = dir.x * objectDir.x + dir.z * objectDir.z;
  const tangent = { x: dir.x - along * objectDir.x, z: dir.z - along * objectDir.z };
  const bend = spinY * 0.5 * Math.max(0, along);
  return { x: tangent.x + objectDir.x * bend, z: tangent.z + objectDir.z * bend };
}

export interface GuideSegment {
  from: Vec2;
  to: Vec2;
  kind: 'cue' | 'object' | 'cueAfter';
}

export interface GuidePlan {
  segments: GuideSegment[];
  /** Where the ghost ball goes (cue ball centre at contact). */
  ghost: Vec2 | null;
  /** End of the main line, for a small end marker when there is no ghost ball. */
  end: Vec2 | null;
  hit: Hit | null;
}

/** Everything the guide draws for an aim, given the style of the current difficulty. */
export function planGuide(
  scene: AimScene,
  angle: number,
  spin: { x: number; y: number },
  style: GuideStyle,
): GuidePlan {
  const plan: GuidePlan = { segments: [], ghost: null, end: null, hit: null };
  if (style.cueLine === 'none') return plan;
  const dir = { x: Math.cos(angle), z: Math.sin(angle) };

  if (style.cueLine === 'short') {
    plan.segments.push({
      from: scene.cue,
      to: along(scene.cue, dir, style.shortLength),
      kind: 'cue',
    });
    return plan;
  }

  let origin = scene.cue;
  let d = dir;
  let hit = castBall(origin, d, scene);
  for (let bounce = 0; ; bounce++) {
    plan.segments.push({ from: origin, to: hit.point, kind: 'cue' });
    if (hit.kind !== 'cushion' || bounce >= style.cushionBounces) break;
    origin = hit.point;
    d = reflect(d, hit.normal);
    hit = castBall(origin, d, scene);
  }
  plan.hit = hit;
  plan.end = hit.point;

  if (hit.kind === 'ball') {
    if (style.ghostBall) plan.ghost = hit.point;
    const objectDir = objectBallDirection(hit.point, hit.ballPos);
    if (style.objectLine > 0) {
      plan.segments.push({
        from: hit.ballPos,
        to: along(hit.ballPos, objectDir, style.objectLine),
        kind: 'object',
      });
    }
    if (style.cueAfterLine > 0) {
      const after = cueBallAfterContact(d, objectDir, spin.y);
      const strength = Math.min(1, Math.hypot(after.x, after.z));
      if (strength > 0.05) {
        plan.segments.push({
          from: hit.point,
          to: along(hit.point, normalize(after), style.cueAfterLine * strength),
          kind: 'cueAfter',
        });
      }
    }
  }
  return plan;
}

function along(p: Vec2, d: Vec2, t: number): Vec2 {
  return { x: p.x + d.x * t, z: p.z + d.z * t };
}

function normalize(v: Vec2): Vec2 {
  const l = Math.hypot(v.x, v.z);
  return l > EPS ? { x: v.x / l, z: v.z / l } : { x: 0, z: 0 };
}
