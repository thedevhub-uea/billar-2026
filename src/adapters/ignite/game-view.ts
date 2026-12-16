import { PHYSICS_TICK_RATE, type PhysicsState } from '@shared';
import type { GameEngine, Playback } from '../../engine/game-engine';
import { loadTable, gameWorld } from './game-physics';

import { initialShot } from '../../ignite/sim/cue';
import { View } from '../../ignite/view/render';
import { Sound } from '../../ignite/audio';
import { config, quality } from '../../ignite/config';
import { textileConfig, preset } from '../../ignite/fiber-settings';

/** One document owns one scene. Replay follows GameEngine, never the display frame rate. */
export function mountIgnite(
  canvas: HTMLCanvasElement,
  engine: GameEngine,
  fibers: HTMLInputElement,
) {
  Object.assign(config, quality.Low, { profile: 'Low' });
  Object.assign(textileConfig, preset('Performance'), { preset: 'Performance' });
  const world = gameWorld();
  const configure = () => {
    Object.assign(
      textileConfig,
      fibers.checked ? { mode: 'Dynamic Ball Zones', density: 0.12 } : { mode: 'Texture Only' },
    );
  };
  const recover = (e: KeyboardEvent) => {
    if (e.key === 'F8') {
      fibers.checked = false;
      configure();
    }
  };
  configure();
  fibers.addEventListener('change', configure);
  window.addEventListener('keydown', recover);
  config.guide = true;
  const view = new View(world);
  const sound = new Sound();
  const start = () => void sound.start();
  window.addEventListener('pointerdown', start);
  world.onImpact = (e) => {
    sound.impact(e);
    view.particles.hit(e);
  };
  let previous: PhysicsState | null = null;
  let playback: Readonly<Playback> | null = null;
  let ticks = 0;
  world.rack();
  const resize = new ResizeObserver(() => view.post.resize());
  resize.observe(canvas);
  const close = (e: PageTransitionEvent) => {
    if (e.persisted) return;
    window.removeEventListener('pagehide', close);
    window.removeEventListener('pointerdown', start);
    fibers.removeEventListener('change', configure);
    window.removeEventListener('keydown', recover);
    resize.disconnect();
    world.onImpact = undefined;
    void sound.ctx?.close();
    view.dispose();
  };
  window.addEventListener('pagehide', close);
  return (dt: number, angle: number, power: number) => {
    const pb = engine.currentPlayback;
    if (pb) {
      if (pb !== playback) {
        loadTable(world, pb.before, pb.shot);
        ticks = 0;
      }
      const next = Math.floor(pb.tick);
      if (next > ticks) world.advance((next - ticks) / PHYSICS_TICK_RATE);
      ticks = next;
    } else if (engine.table !== previous || playback) {
      if (engine.table) loadTable(world, engine.table);
      else world.rack();
    }
    previous = engine.table;
    playback = pb;
    view.frame(
      { ...initialShot, angle: pb?.shot.angle ?? angle, power: pb?.shot.power ?? power },
      dt,
    );
    sound.update(view.rig.camera, world);
  };
}
