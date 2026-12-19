import { PHYSICS_TICK_RATE, type PhysicsState } from '@shared';
import type { GameEngine, Playback } from '../../engine/game-engine';
import { loadTable, gameWorld } from './game-physics';

import { initialShot } from '../../ignite/sim/cue';
import { View } from '../../ignite/view/render';
import { Sound } from '../../ignite/audio';
import { config, quality } from '../../ignite/config';
import { textileConfig, preset } from '../../ignite/fiber-settings';
import { pockets } from '../../ignite/sim/table';
import { Vector3, Raycaster, Plane, Vector2 } from 'three';
import { BusFeedback } from '../../effects/bus-feedback';
import { FeedbackOverlay } from '../../effects/feedback-overlay';
import type { Feedback } from '../../effects/shot-tracker';
import { GameAudio } from '../../audio/game-audio';

/** One document owns one scene. Replay follows GameEngine, never the display frame rate. */
export function mountIgnite(
  canvas: HTMLCanvasElement,
  engine: GameEngine,
  fibers: HTMLInputElement,
  observe?: (moved: boolean, complete: boolean) => void,
  profile: keyof typeof quality = 'Low',
) {
  Object.assign(config, quality[profile], { profile });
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
    if (e.kind === 'ball') view.bursts.burst('impact', e.p, e.impulse);
  };
  const stopFeedback = mountFeedback(canvas, engine, view, sound);
  let previous: PhysicsState | null = null;
  let playback: Readonly<Playback> | null = null;
  let ticks = 0;
  world.rack();
  const resize = new ResizeObserver(() => view.post.resize());
  resize.observe(canvas);
  let disposed = false;
  const close = (e: PageTransitionEvent) => {
    if (e.persisted || disposed) return;
    disposed = true;
    window.removeEventListener('pagehide', close);
    window.removeEventListener('pointerdown', start);
    fibers.removeEventListener('change', configure);
    window.removeEventListener('keydown', recover);
    resize.disconnect();
    world.onImpact = undefined;
    stopFeedback();
    if (sound.ctx && sound.ctx.state !== 'closed') void sound.ctx.close();
    view.dispose();
  };
  window.addEventListener('pagehide', close);
  const draw = (dt: number, angle: number, power: number) => {
    const pb = engine.currentPlayback;
    if (pb) {
      if (pb !== playback) {
        view.bursts.reset();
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
    view.bursts.advance(dt * engine.speed);
    const cue = observe && pb?.before.balls.find((b) => b.id === 0);
    const moved = !!cue && (cue.pos.x !== world.balls[0]!.p.x || cue.pos.z !== world.balls[0]!.p.z);
    observe?.(moved, false);
    view.frame(
      { ...initialShot, angle: pb?.shot.angle ?? angle, power: pb?.shot.power ?? power },
      dt,
    );
    if (!view.post.pending && !view.renderer.getContext().isContextLost()) observe?.(moved, true);
    sound.update(view.rig.listener, world);
  };
  return Object.assign(draw, {
    camera: (index: number) => view.rig.setMode(index, world, initialShot),
    point: (x: number, y: number) => {
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), view.rig.camera);
      return ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -0.028575), new Vector3());
    },
    screen: (x: number, z: number) => {
      const v = new Vector3(x, 0.028575, z).project(view.rig.camera);
      return [((v.x + 1) * canvas.clientWidth) / 2, ((1 - v.y) * canvas.clientHeight) / 2];
    },
    quality: (next: keyof typeof quality) => {
      Object.assign(config, quality[next], { profile: next });
      view.post.cancel();
      view.apply();
    },
    mute: (value: boolean) => {
      config.muted = value;
    },
    get disposed() {
      return disposed;
    },
    dispose: () => close(new PageTransitionEvent('pagehide')),
  });
}

/**
 * Sound and 2D feedback for potting, near misses, scores, combos, fouls and cleared
 * tables. It only listens to the game bus (docs/motor-y-guardado.md) and never changes
 * the game. Returns a function that removes it.
 */
function mountFeedback(canvas: HTMLCanvasElement, engine: GameEngine, view: View, sound: Sound) {
  const point = new Vector3();
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const area = () => canvas.getBoundingClientRect();
  const overlay = new FeedbackOverlay(
    document.body,
    (i) => {
      const q = pockets[[4, 3, 5, 1, 0, 2][i] ?? -1];
      if (!q) return null;
      const r = area();
      point.copy(q).project(view.rig.camera);
      if (point.z > 1) return null;
      return {
        x: r.left + ((point.x + 1) / 2) * r.width,
        y: r.top + ((1 - point.y) / 2) * r.height,
      };
    },
    () => (config.particles <= 0 ? 'off' : config.profile === 'Low' ? 'low' : 'full'),
    reduced,
    area,
  );
  const audio = new GameAudio(() => sound.ctx);
  const map = new BusFeedback();
  const show = (list: Feedback[]) => {
    for (const f of list) {
      audio.play(f);
      overlay.show(f);
      if (f.type === 'combo') view.bursts.burst('combo', view.world.balls[0]!.p, f.n);
      if (f.type === 'cleared' || f.type === 'chaos')
        view.bursts.burst('clear', new Vector3(0, 0.06, 0), 1);
    }
  };
  const bus = engine.bus;
  const offs = [
    bus.on('phase_changed', ({ to }) => {
      if (to === 'cpu_turn') audio.transition('cpu');
      if (to === 'round_end') audio.transition('round');
      if (to === 'game_over' && (engine.mode === 'run' || engine.winner))
        audio.transition(engine.winner === 'player' ? 'win' : 'lose');
    }),
    bus.on('shot_started', () => show(map.shotStarted())),
    bus.on('ball_potted', (e) => show(map.potted(e))),
    bus.on('pocket_rattle', (e) => show(map.rattle(e))),
    bus.on('ball_collision', (e) => show(map.tick(e.tick))),
    bus.on('cushion_hit', (e) => show(map.tick(e.tick))),
    bus.on('shot_ended', () => show(map.shotEnded())),
    bus.on('score_computed', (b) => show(map.score(b))),
    bus.on('combo_detected', ({ n }) => show(map.combo(n))),
    bus.on('table_cleared', () => show(map.tableCleared())),
    bus.on('chaos_clear', () => show(map.chaosClear())),
    bus.on('foul', ({ type }) => show(map.foul(type))),
  ];
  let last = performance.now();
  let frame = requestAnimationFrame(function loop(now) {
    audio.update(config);
    overlay.update((now - last) / 1000);
    last = now;
    frame = requestAnimationFrame(loop);
  });
  return () => {
    cancelAnimationFrame(frame);
    offs.forEach((off) => off());
    overlay.canvas.remove();
  };
}
