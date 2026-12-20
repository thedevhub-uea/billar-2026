import { it, expect } from 'vitest';
import { tableEngine, deal, resolveAction } from '../src/adapters/ignite/duel-authority';
import type { ShotInput, Vec2 } from '@shared';

// Inputs recorded from the offline planner on a fixed rack. No state injection or bot port at runtime.
const inputs: Record<string, { seat: number; place?: Vec2; shot: ShotInput }[]> = {
  eight: [
    {
      seat: 0,
      place: { x: -0.90535125, z: 0 },
      shot: { angle: -0.00034495546482503413, power: 0.98, spin: { x: 0, y: 0 } },
    },
    { seat: 0, shot: { angle: 0.957370061042989, power: 0.3, spin: { x: 0, y: 0 } } },
    { seat: 0, shot: { angle: -2.2790839075675864, power: 0.3, spin: { x: 0, y: -0.3 } } },
    { seat: 0, shot: { angle: 3.126788210535915, power: 0.62, spin: { x: 0, y: 0.35 } } },
    { seat: 0, shot: { angle: 2.1069704006178656, power: 0.45, spin: { x: 0, y: -0.3 } } },
    { seat: 0, shot: { angle: -0.8746201491714816, power: 0.62, spin: { x: 0, y: 0.35 } } },
    { seat: 0, shot: { angle: 3.053434994152025, power: 0.57, spin: { x: 0, y: 0 } } },
    { seat: 1, shot: { angle: 1.0334730843841933, power: 0.45, spin: { x: 0, y: -0.3 } } },
    { seat: 1, shot: { angle: -0.9224199482045489, power: 0.3, spin: { x: 0, y: -0.3 } } },
    { seat: 1, shot: { angle: 2.6735890524665193, power: 0.62, spin: { x: 0, y: 0.35 } } },
    { seat: 1, shot: { angle: 2.717121397376361, power: 0.78, spin: { x: 0, y: 0 } } },
    { seat: 1, shot: { angle: 0.7205257874986839, power: 0.3, spin: { x: 0, y: 0.35 } } },
    { seat: 1, shot: { angle: 2.792043794446368, power: 0.45, spin: { x: 0, y: 0 } } },
  ],
  nine: [
    {
      seat: 0,
      place: { x: -0.90535125, z: -0.5721350000000001 },
      shot: { angle: 0.37230656444126964, power: 0.84, spin: { x: 0, y: 0 } },
    },
    { seat: 0, shot: { angle: 0.5785404631786601, power: 0.57, spin: { x: 0, y: 0 } } },
    { seat: 1, shot: { angle: 0.07063395501778236, power: 0.62, spin: { x: 0, y: 0.35 } } },
    { seat: 1, shot: { angle: -1.4536416141986088, power: 0.78, spin: { x: 0, y: 0 } } },
    { seat: 1, shot: { angle: 0.6644584236531593, power: 0.62, spin: { x: 0, y: 0.35 } } },
    { seat: 1, shot: { angle: 0.0377537247475297, power: 0.57, spin: { x: 0, y: 0 } } },
    { seat: 0, shot: { angle: 0.40884003372499633, power: 0.3, spin: { x: 0, y: 0.35 } } },
    { seat: 0, shot: { angle: -0.837303787057289, power: 0.57, spin: { x: 0, y: 0 } } },
    { seat: 1, shot: { angle: 3.008454556120144, power: 0.62, spin: { x: 0, y: 0.35 } } },
    { seat: 1, shot: { angle: -1.7289638405355532, power: 0.78, spin: { x: 0, y: 0.35 } } },
    { seat: 1, shot: { angle: 0.14625537647443015, power: 0.62, spin: { x: 0, y: 0 } } },
  ],
};
it.each(['eight', 'nine'] as const)(
  'plays %s from break to victory, hot-seat and authoritative',
  (variant) => {
    const game = tableEngine();
    game.startDuel('normal', 'cup', variant, 'classic');
    game.beginRound();
    let official = deal({ style: 'classic', variant }, 'cup');
    for (const { seat, place, shot } of inputs[variant]!) {
      expect(game.turn).toBe(seat ? 'cpu' : 'player');
      if (place) {
        game.placeCueBall(place);
        official = resolveAction(official, seat, { place }).game;
      }
      game.startCharging();
      game.shoot(shot);
      game.skipPlayback();
      official = resolveAction(official, seat, { shot }).game;
      expect(game.snapshot()).toEqual(official);
    }
    expect(official.phase).toBe('game_over');
    expect(official.winner).not.toBeNull();
  },
  15000,
);
