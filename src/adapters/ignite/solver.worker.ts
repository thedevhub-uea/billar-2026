import type { PhysicsState, ShotInput } from '@shared';
import { gamePhysics } from './game-physics';
self.onmessage = ({ data }: MessageEvent<{ state: PhysicsState; shot: ShotInput; id: number }>) => {
  const { id, state, shot } = data;
  const start = performance.timeOrigin + performance.now();
  const result = gamePhysics.simulate(state, shot);
  const end = performance.timeOrigin + performance.now();
  self.postMessage({ id, result, start, end });
};
