import * as T from 'three';
import { random } from '../sim/table.ts';

export function canvas(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c.getContext('2d')!;
}
export function tile(c: CanvasRenderingContext2D, srgb = false) {
  const tex = new T.CanvasTexture(c.canvas);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function grain() {
  const rng = random(),
    size = 512;
  const bytes = new Uint8Array(size * size * 4);
  for (let i = 0; i < bytes.length; i++) bytes[i] = rng() * 256;
  const tex = new T.DataTexture(bytes, size, size);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function paintNumbers() {
  const c = canvas(2048),
    cell = 512;
  c.fillStyle = '#000';
  c.fillRect(0, 0, 2048, 2048);
  c.fillStyle = 'white';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let i = 1; i <= 15; i++) {
    c.save();
    c.translate(((i % 4) + 0.5) * cell, (Math.floor(i / 4) + 0.5) * cell);
    c.scale(i >= 10 ? 0.81 : 1, 1.04);
    c.font = '900 342px Arial, sans-serif';
    c.fillText(String(i), 0, 15);
    if (i === 6 || i === 9) c.fillRect(-65, 143, 130, 14);
    c.restore();
  }
  const tex = tile(c);
  tex.flipY = false;
  return tex;
}
export function patina() {
  const c = canvas(1024),
    rng = random(9);
  c.fillStyle = 'black';
  c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4400; i++) {
    const x = rng() * 1024,
      y = rng() * 1024;
    c.lineWidth = rng() * 0.75 + 0.13;
    c.strokeStyle = 'rgba(255,255,255,' + (0.25 + rng() * 0.74) + ')';
    c.beginPath();
    c.arc(x, y, 65 + rng() * 150, 0, 0);
    const a = rng() * 6.28;
    c.beginPath();
    c.arc(x, y, 65 + rng() * 150, a, a + 0.48 * rng() ** 4);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.62)';
    c.fillRect(x, y, rng() * 1.25, rng() * 1.25);
  }
  return tile(c);
}
export function noiseMap(size: number, kind: 'wood' | 'stone' | 'leather' | 'rope') {
  const c = canvas(size),
    img = c.createImageData(size, size),
    data = img.data,
    rng = random(31);
  const base = Float32Array.from({ length: 65536 }, rng);
  const f = (i: number, j: number) => base[(i & 255) + ((j & 255) << 8)]!;
  function noise(x: number, y: number, n: number, m: number) {
    x *= n;
    y *= m;
    const i = Math.floor(x) & (n - 1),
      j = Math.floor(y) & (m - 1),
      a = (i + 1) & (n - 1),
      b = (j + 1) & (m - 1);
    x -= Math.floor(x);
    y -= Math.floor(y);
    x = x * x * (3 - 2 * x);
    y = y * y * (3 - 2 * y);
    return (
      (1 - x) * ((1 - y) * f(i, j) + y * f(i, b)) + x * ((1 - y) * f(a, j) + y * f(a, b)) - 0.5
    );
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const s = x / size,
        t = y / size,
        i = (y * size + x) * 4;
      let value: number;
      if (kind === 'wood') {
        const v =
          t + noise(s, t, 4, 8) * 0.047 + noise(s, t, 8, 16) * 0.009 + noise(s, t, 2, 2) * 0.12;
        const rings = Math.sin(6.283185 * (v * 34 + noise(s, v, 4, 32) * 1.3));
        value =
          177 +
          noise(s, v, 2, 16) * 99 +
          noise(s, v, 4, 128) * 65 +
          noise(s, v, 32, 256) * 40 +
          rings * 12 -
          rings ** 8 * 19 +
          (rng() - 0.5) * 16;
        if (noise(s, v, 128, 256) > 0.33) value -= 45;
      } else if (kind === 'rope')
        value =
          190 +
          30 * Math.cos(2 * Math.PI * (s * 12 + t * 3)) +
          24 * Math.sin(2 * Math.PI * (s * 24 + t * 6)) +
          42 * (rng() - 0.5);
      else {
        let n = 0;
        for (let k = 2; k < 257; k *= 2)
          n +=
            noise(s, t, k, k) *
            (kind === 'leather' ? Math.pow(k, 0.23) * 12 : 85 / Math.pow(k, 0.32));
        value = 183 + n + (rng() - 0.5) * 37;
      }
      data[i] = data[i + 1] = data[i + 2] = value;
      data[i + 3] = 255;
    }
  c.putImageData(img, 0, 0);
  return tile(c, true);
}
