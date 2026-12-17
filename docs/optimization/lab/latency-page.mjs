import { GameEngine } from '../../../src/engine/game-engine';
import { createMockPorts } from '../../../src/engine/mocks';
import { mountIgnite } from '../../../src/adapters/ignite/game-view';
import { browserPhysics } from '../../../src/adapters/ignite/browser-physics';
import { gamePhysics } from '../../../src/adapters/ignite/game-physics';
import { config } from '../../../src/ignite/config';

const now = () => performance.now();
const raf = () => new Promise((resolve) => requestAnimationFrame(resolve));
async function digest(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');
}
export async function sample(reps) {
  let marks;
  const physics = browserPhysics((start, end, received) =>
    Object.assign(marks, { start, end, received }),
  );
  const engine = new GameEngine({ ports: { ...createMockPorts(), physics } });
  const canvas = document.querySelector('canvas'),
    fibers = document.querySelector('input');
  const draw = mountIgnite(canvas, engine, fibers, (moved, complete) => {
    if (marks && moved) marks[complete ? 'frame' : 'movement'] ??= now();
  });
  const gl = canvas.getContext('webgl2');
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  engine.bus.on('shot_started', () => {
    marks.playback = now();
  });
  engine.startRun('club');
  engine.beginRound();
  const rack = engine.snapshot();
  const samples = [];
  const scenarios = [
    ['simple', 0.15, 0, 0, 1],
    ['break', 0.8, 0, 0, 1],
    ['spin', 0.8, 0, 0.5, 1],
    ['cut', 0.97, 0.07, -0.6, 1],
    ['slow', 0.8, 0, 0, 0.1],
  ];
  for (const [id, power, angle, spin, rate] of scenarios) {
    const state = structuredClone(rack);
    if (id === 'simple') state.physics.balls = state.physics.balls.filter((b) => b.id === 0);
    const shot = { angle, power, spin: { x: spin, y: -spin / 2 } };
    const expected = await digest(gamePhysics.simulate(state.physics, shot));
    for (let i = -1; i < reps; i++) {
      engine.restore(state);
      engine.setTimeScale(rate);
      fibers.checked = i % 2 === 1;
      fibers.dispatchEvent(new Event('change'));
      config.particles = i % 2 === 1 ? 25 : 0;
      marks = null;
      for (let warm = 0; warm < 8; warm++) {
        await raf();
        draw(1 / 144, angle, power);
      }
      engine.startCharging();
      marks = { command: now() };
      engine.shoot(shot);
      let prev = marks.command;
      while (!marks.frame) {
        await raf();
        const t = now();
        if (t - marks.command > 8000 || gl.isContextLost())
          throw Error('Missing complete frame: ' + id);
        const dt = (t - prev) / 1000;
        engine.update(dt);
        draw(dt, angle, power);
        prev = t;
      }
      const result = await digest(engine.currentPlayback.result);
      if (result !== expected || !marks.received || gl.getError()) throw Error('Mismatch: ' + id);
      const points = Object.fromEntries(
        Object.entries(marks).map(([k, v]) => [k, +(v - marks.command).toFixed(3)]),
      );
      samples.push({
        id,
        warmup: i < 0,
        zones: fibers.checked,
        particles: config.particles,
        rate,
        result,
        ...points,
      });
    }
  }
  return {
    renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'hidden',
    dpr: devicePixelRatio,
    css: [canvas.clientWidth, canvas.clientHeight],
    framebuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    profile: config.profile,
    samples,
  };
}
