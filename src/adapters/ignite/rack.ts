import {
  ENGINE_VERSION,
  type BallState,
  type GameMode,
  type PhysicsState,
  type TableGeometry,
} from '@shared';
import type { Variant } from '../../rules/types';
export function createRack(
  seed: string,
  mode: GameMode,
  variant: Variant = mode === 'duel' ? 'nine' : 'eight',
): PhysicsState {
  const table = createDefaultTable();
  const radius = table.ballRadius;
  const random = seededRandom(seed);
  const rackX = table.width * 0.22;
  const spacing = radius * 2 * 1.0005;
  const balls: BallState[] = [createBall(0, -table.width * 0.25, 0)];

  if (variant === 'nine') {
    const remaining = shuffle([2, 3, 4, 5, 6, 7, 8], random);
    const layout = [
      [1],
      [remaining[0], remaining[1]],
      [remaining[2], 9, remaining[3]],
      [remaining[4], remaining[5]],
      [remaining[6]],
    ];
    for (let column = 0; column < layout.length; column++) {
      const ids = layout[column] ?? [];
      for (let row = 0; row < ids.length; row++) {
        const id = ids[row];
        if (id === undefined) continue;
        const z = (row - (ids.length - 1) / 2) * spacing;
        balls.push(createBall(id, rackX + column * spacing * (Math.sqrt(3) / 2), z));
      }
    }
  } else {
    const remaining = shuffle(
      Array.from({ length: 15 }, (_, index) => index + 1).filter(
        (id) => id !== 1 && id !== 2 && id !== 8 && id !== 15,
      ),
      random,
    );
    for (let row = 0; row < 5; row++) {
      for (let position = 0; position <= row; position++) {
        let id: number;
        if (row === 0) id = 1;
        else if (row === 2 && position === 1) id = 8;
        else if (row === 4 && position === 0) id = 2;
        else if (row === 4 && position === 4) id = 15;
        else id = remaining.shift() ?? 1;
        const z = (position - row / 2) * spacing;
        balls.push(createBall(id, rackX + row * spacing * (Math.sqrt(3) / 2), z));
      }
    }
  }

  return { tick: 0, balls, table, engineVersion: ENGINE_VERSION };
}
/** Table dimensions and six standard pocket openings, in metres. */
export function createDefaultTable(): TableGeometry {
  const width = 2.54;
  const height = 1.27;
  const ballRadius = 0.028575;
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const cornerPocketRadius = 0.073;
  const sidePocketRadius = 0.067;
  const cornerGap = cornerPocketRadius + ballRadius * 0.65;
  const sideGap = sidePocketRadius + ballRadius * 1.2;
  const top = -halfHeight;
  const bottom = halfHeight;
  const left = -halfWidth;
  const right = halfWidth;

  return {
    width,
    height,
    ballRadius,
    cushions: [
      [
        { x: left + cornerGap, z: top },
        { x: -sideGap, z: top },
      ],
      [
        { x: sideGap, z: top },
        { x: right - cornerGap, z: top },
      ],
      [
        { x: left + cornerGap, z: bottom },
        { x: -sideGap, z: bottom },
      ],
      [
        { x: sideGap, z: bottom },
        { x: right - cornerGap, z: bottom },
      ],
      [
        { x: left, z: top + cornerGap },
        { x: left, z: bottom - cornerGap },
      ],
      [
        { x: right, z: top + cornerGap },
        { x: right, z: bottom - cornerGap },
      ],
    ],
    pockets: [
      { center: { x: left, z: top }, radius: cornerPocketRadius },
      { center: { x: 0, z: top }, radius: sidePocketRadius },
      { center: { x: right, z: top }, radius: cornerPocketRadius },
      { center: { x: left, z: bottom }, radius: cornerPocketRadius },
      { center: { x: 0, z: bottom }, radius: sidePocketRadius },
      { center: { x: right, z: bottom }, radius: cornerPocketRadius },
    ],
  };
}
function createBall(id: number, x: number, z: number): BallState {
  return {
    id,
    pos: { x, z },
    v: { x: 0, z: 0 },
    r: { x: 0, z: 0 },
    sw: 0,
    potted: false,
  };
}

function seededRandom(seed: string): () => number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index++) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(values: T[], random: () => number): T[] {
  for (let index = values.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    const value = values[index];
    values[index] = values[swapIndex] as T;
    values[swapIndex] = value as T;
  }
  return values;
}
