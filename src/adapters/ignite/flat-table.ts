import type { GameEngine } from '../../engine/game-engine';
import { gameWorld, loadTable } from './game-physics';
import { PHYSICS_TICK_RATE } from '@shared';
import { R, X, Z } from '../../ignite/sim/table';

import { club } from '../../audio/club';
// A canvas projection of IGNITE for devices which cannot create a WebGL context.
export function flatTable(canvas: HTMLCanvasElement, engine: GameEngine) {
  const ctx = canvas.getContext('2d')!;
  const world = gameWorld();
  world.onImpact = (e) => club.physical?.impact(e);
  let previous: unknown;
  let tick = 0;
  const scale = () =>
    Math.min((canvas.clientWidth - 48) / (2 * X), (canvas.clientHeight - 220) / (2 * Z));
  const screen = (x: number, z: number) => [
    canvas.clientWidth / 2 + x * scale(),
    canvas.clientHeight / 2 + z * scale(),
  ];
  const colors = [
    'ivory',
    '#ffc343',
    '#284bd2',
    '#cc282b',
    '#702e85',
    '#fd812e',
    '#117036',
    '#892519',
    '#15151d',
  ];
  function frame(_: number, angle: number) {
    const pb = engine.currentPlayback;
    if (!engine.table) return;
    if ((pb ?? engine.table) !== previous) {
      previous = pb ?? engine.table;
      tick = 0;
      loadTable(world, pb?.before ?? engine.table, pb?.shot);
    }
    if (pb) {
      const next = Math.floor(pb.tick);
      world.advance((next - tick) / PHYSICS_TICK_RATE);
      tick = next;
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const s = scale();
    ctx.setTransform(s, 0, 0, s, w / 2, h / 2);
    ctx.clearRect(-w / s, -h / s, (2 * w) / s, (2 * h) / s);
    ctx.fillStyle = '#775137';
    ctx.fillRect(-X - 0.06, -Z - 0.06, X * 2 + 0.12, Z * 2 + 0.12);
    ctx.fillStyle = '#197665';
    ctx.fillRect(-X, -Z, X * 2, Z * 2);
    function circle(x: number, z: number, r: number, color: string) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, z, r, 0, 2 * Math.PI);
      ctx.fill();
    }
    for (const p of engine.table.table.pockets) circle(p.center.x, p.center.z, p.radius, '#061d1a');
    const cue = world.balls[0]!;
    if (engine.phase === 'aiming') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-X, -Z, X * 2, Z * 2);
      ctx.clip();
      ctx.lineWidth = 0.004;
      ctx.strokeStyle = 'ivory';
      ctx.setLineDash([0.02, 0.02]);
      ctx.beginPath();
      ctx.moveTo(cue.p.x, cue.p.z);
      ctx.lineTo(cue.p.x + 3 * Math.cos(angle), cue.p.z + 3 * Math.sin(angle));
      ctx.stroke();
      ctx.restore();
    }
    for (const b of world.balls) {
      if (!b.active || b.bag >= 0 || b.p.y < 0) continue;
      const { x, z } = b.p;
      if (b.id > 8) circle(x, z, R, 'white');
      circle(x, z, b.id > 8 ? R * 0.84 : R, colors[b.id > 8 ? b.id - 8 : b.id]!);
      if (b.id) {
        circle(x, z, R * 0.6, 'ivory');
        ctx.font = 'bold 0.024px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#161616';
        ctx.fillText(String(b.id), x, z + 0.009);
      }
    }
  }
  return Object.assign(frame, {
    anchor: (i: number) => {
      const p = engine.table?.table.pockets[i];
      if (!p) return null;
      const [x, y] = screen(p.center.x, p.center.z);
      return { x: x!, y: y! };
    },
    screen,
    point: (u: number, v: number) => ({
      x: ((u - 0.5) * canvas.clientWidth) / scale(),
      z: ((v - 0.5) * canvas.clientHeight) / scale(),
    }),
  });
}
