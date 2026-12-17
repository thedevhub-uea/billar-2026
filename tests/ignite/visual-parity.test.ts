import { createHash } from 'node:crypto';
import { test, expect, vi } from 'vitest';
import { gamePhysics, gameWorld, loadTable } from '../../src/adapters/ignite/game-physics';
import { config, quality } from '../../src/ignite/config';
import { Rig, TOP_DOWN } from '../../src/ignite/view/camera';
import { TableBursts } from '../../src/ignite/view/celebrations';
import { initialShot } from '../../src/ignite/sim/cue';
import { ResolutionController } from '../../src/ignite/resolution-controller';

test.each([
  { name: 'break', angle: 0, power: 0.8, side: 0 },
  { name: 'cut with spin', angle: 0.07, power: 0.97, side: -0.6 },
  { name: 'scratch', angle: Math.PI / 2, power: 0.25, side: 0 },
])(
  'preserves intermediate motion and contact order across display changes: $name',
  ({ name, angle, power, side }) => {
    const state = gamePhysics.createRack('club', 'duel');
    if (name === 'scratch') {
      state.balls = state.balls.slice(0, 1);
      state.balls[0]!.pos = { x: 0, z: 0.35 };
    }
    const original = { ...config };
    vi.stubGlobal('innerWidth', 1920);
    vi.stubGlobal('innerHeight', 1080);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    try {
      const variants = [
        { mode: 0, profile: quality.Low, adaptive: false, level: 0 },
        { mode: TOP_DOWN, profile: quality.Medium, adaptive: true, level: 25 },
        { mode: 3, profile: quality.High, adaptive: false, level: 50 },
        { mode: 0, profile: quality.Ultra, adaptive: true, level: 100 },
        { mode: 2, profile: quality.Extreme, adaptive: false, level: 150 },
      ];
      const digests = variants.map(({ mode, profile, adaptive, level }) => {
        Object.assign(config, original, profile, { adaptive, particles: level });
        const world = gameWorld(),
          rig = new Rig();
        const shot = { ...initialShot, angle, power };
        loadTable(world, state, { angle, power, spin: { x: side, y: -side / 2 } });
        expect(world.hz).toBe(480);
        expect(world.iterations).toBe(3);
        rig.home();
        if (mode === 3) rig.macro(6, world);
        else rig.setMode(mode, world, shot);
        const fx = new TableBursts(rig.camera, () => config.particles);
        const control = new ResolutionController();
        const hash = createHash('sha256');
        let gone = false;
        world.onContact = (event) => {
          hash.update(JSON.stringify(event));
          if (event.kind === 'drop') gone = true;
        };
        world.onImpact = (event) => fx.burst('impact', event.p, event.impulse);
        try {
          let scale = 1;
          for (let step = 0; step < 960; step++) {
            world.advance(1 / 480);
            if (step % 4 === 0) {
              rig.frame(world, shot, 1 / 120);
              fx.advance(1 / 120);
              if (adaptive) scale = control.sample(22, 4, 19);
            }
            for (const ball of world.balls)
              if (ball.active)
                hash.update(JSON.stringify([ball.id, ball.p, ball.v, ball.q, ball.w, ball.bag]));
          }
          if (adaptive) expect(scale).toBeLessThan(1);
          if (name === 'scratch') expect(gone).toBe(true);
          return hash.digest('hex');
        } finally {
          fx.dispose();
        }
      });
      expect(new Set(digests).size).toBe(1);
    } finally {
      Object.assign(config, original);
      vi.unstubAllGlobals();
    }
  },
  20000,
);
