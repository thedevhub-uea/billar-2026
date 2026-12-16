import type { PhysicsState, ShotInput } from '@shared';
import { gamePhysics } from './game-physics';
self.onmessage = ({ data }: MessageEvent<{ state: PhysicsState; shot: ShotInput; id: number }>) => {
  const { id, state, shot } = data;
  self.postMessage({ id, result: gamePhysics.simulate(state, shot) });
};
