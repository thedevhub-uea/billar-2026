import * as T from 'three';
import { random } from '../sim/table.ts';
import { canvas, tile } from './resources.ts';

// Unroll the shaft and butt onto adjacent strips. U closes around the grain,
// V follows the stick, with a four-point darker splice emerging from the grip.
const width = 384,
  height = 3072,
  joint = 2304;
export function timber(wood: T.Texture) {
  const rand = random(1843);
  const dye = canvas(width),
    relief = canvas(width);
  dye.canvas.height = relief.canvas.height = height;
  const rgb = dye.createImageData(width, height);
  const detail = relief.createImageData(width, height);
  const grain = canvas(1024);
  grain.drawImage(wood.image as HTMLCanvasElement, 0, 0);
  const data = grain.getImageData(0, 0, 1024, 1024).data;
  const points = [0.217, 0.194, 0.232, 0.204];
  for (let y = 0; y < height; y++) {
    const butt = y >= joint;
    const t = butt ? (y - joint) / (height - joint) : y / joint;
    const r = butt ? 1 : 0.79 - 0.37 * t;
    const drift = 0.028 * Math.sin(17 * t) + 0.216 * t;
    for (let x = 0; x < width; x++) {
      const i = (x + width * y) * 4;
      const u = x / width;
      const theta = 2 * Math.PI * u + drift;
      // The growth rings cross a taper. Their visible spacing changes over
      // the circumference, including the back of the stick.
      const ring = Math.cos(theta) * r * 5 + 0.52 * Math.cos(theta * 2) + 2.8 * t;
      const cross = 16 * Math.sin(theta * 2 + 0.8) + 38 * ring;
      const row = Math.round(453 + cross) & 1023;
      const n = data[4 * (row * 1024 + (Math.floor(y * 0.57) & 1023))]! / 255;
      const q = Math.sin(6.283185 * ring + n * 1.27);
      const late = ((1 + q) * 0.5) ** 9;
      const pore = rand();
      const v = 145 + n * 112 + q * 5 - 41 * late + 12 * (pore - 0.5);
      const sector = u * 4;
      const inside = 0.5 - Math.abs((sector % 1) - 0.5);
      const edge = Math.max(0.001, inside * 2) ** 0.9 * points[Math.floor(sector)]! - t;
      const splice = butt ? 0 : Math.min(1, Math.max(0, (edge + 0.002) * 230));
      const seam = !butt && Math.abs(edge) < 0.003 ? 0.35 : 0;
      const shade = v * (1 - seam) * (1 - 0.25 * Math.exp(-Math.min(t, 1 - t) * 98));
      rgb.data[i] = shade * (butt ? 0.49 : 0.97 - splice * 0.45);
      rgb.data[i + 1] = shade * (butt ? 0.295 : 0.788 - splice * 0.49);
      rgb.data[i + 2] = shade * (butt ? 0.2 : 0.572 - splice * 0.365);
      rgb.data[i + 3] = 255;
      // Three.js reads height from red and roughness from green.
      detail.data[i] = 105 + 29 * n + 21 * pore - late * 13 - 70 * seam;
      detail.data[i + 1] = 180 - 67 * n + 23 * pore + 20 * late + 170 * seam;
      detail.data[i + 3] = 255;
    }
  }
  dye.putImageData(rgb, 0, 0);
  relief.putImageData(detail, 0, 0);
  // Scored lacquer, short chips and a few diagonal marks near the splice.
  for (let i = 0; i < 680; i++) {
    const long = i < 13;
    const x = long ? (i * 147 + 46) % width : rand() * width;
    const y = long
      ? [610, 655, 740, 827, 1090, 1180, 1840, 2400, 2510, 2600, 2678, 2735, 2890][i]!
      : rand() * height;
    const dx = (rand() - 0.5) * (long ? 99 : 13);
    const dy = long ? 29 + rand() * 68 : 1 + 38 * rand() ** 4;
    const w = long ? 1.6 + rand() * 2.4 : 0.35 + rand() ** 3 * 1.8;
    const path = new Path2D();
    path.moveTo(x, y);
    for (let j = 1; j <= 10; j++) path.lineTo(x + (j * dx) / 10 + rand() * 2.6, y + (j * dy) / 10);
    for (const ctx of [dye, relief]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = ctx === dye ? (long ? '#210f0789' : '#311e0e54') : '#14fa00ad';
      ctx.stroke(path);
      ctx.save();
      ctx.translate(w * 0.8, 0);
      ctx.lineWidth = w * 0.52;
      ctx.strokeStyle = ctx === dye ? '#ffd7927a' : '#dded00ad';
      ctx.stroke(path);
      ctx.restore();
    }
  }
  const channels = tile(relief);
  return new T.MeshStandardMaterial({
    map: tile(dye, true),
    bumpMap: channels,
    roughnessMap: channels,
    bumpScale: 0.00033,
    roughness: 0.93,
  });
}

export function assignTimber(mesh: T.Mesh, butt: boolean) {
  const uv = mesh.geometry.attributes.uv;
  // Leave two texels inside each end to avoid bleeding from the other part.
  const lo = butt ? 2 : height - joint + 2;
  const hi = butt ? height - joint - 2 : height - 2;
  for (let i = 0; i < uv!.count; i++) uv!.setY(i, (lo + uv!.getY(i) * (hi - lo)) / height);
}
