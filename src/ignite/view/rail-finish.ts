import { random, rails } from '../sim/table.ts';
import { canvas, tile } from './resources.ts';
import type { Materials } from './model.ts';

const size = 1536;
const strip = size / rails.length;
const topScale = 5.3;
export function railV(y: number, z: number, index: number) {
  // Unwrap each moulding as a strip. Keep the playing edge and the
  // outside face continuous with the upper surface through the roundover.
  const side = Math.max(0, 0.0375 - y) * 2.13;
  return 1 - (index + 0.5 + topScale * z + Math.sign(z) * side) / rails.length;
}

export function railFinish(m: Materials) {
  const rand = random(7309);
  const dye = canvas(size),
    relief = canvas(size);
  const source = canvas(1024);
  source.drawImage(m.wood.image, 0, 0);
  const wood = source.getImageData(0, 0, 1024, 1024).data;
  const mask = canvas(1024);
  mask.drawImage(m.stone.image, 0, 0);
  const noise = mask.getImageData(0, 0, 1024, 1024).data;
  const rgb = dye.createImageData(size, size),
    channels = relief.createImageData(size, size);
  // Chips and dull patches follow grain but have a separate, irregular border.
  for (let y = 0; y < size; y++) {
    const board = Math.floor(y / strip);
    const v = ((y % strip) + 0.5) / strip - 0.5;
    const edge = Math.max(0, 1 - Math.abs(Math.abs(v) - 0.271) * 15);
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const u = x / size;
      const k = (y & 1023) * 1024 + ((x + 171 * board) & 1023);
      const n = noise[k * 4]! / 255;
      const a = Math.floor(0.56 * x + board * 235) & 1023;
      const b = (y + Math.round(2.4 * Math.sin(u * 11 + board))) & 1023;
      const g = wood[4 * (a + b * 1024)]! / 255;
      const stain = noise[4 * (((x * 2 + board * 113) & 1023) + ((y * 3) & 1023) * 1024)]! / 255;
      const loss = Math.min(1, Math.max(0, (0.39 - n + 0.194 * edge + 0.17 * (stain - 0.6)) * 8));
      const dirt = Math.max(0, 0.66 - stain) * 0.75 + 0.38 * Math.exp(-75 * Math.min(u, 1 - u));
      const value = (36 + 173 * g + 33 * (n - 0.7)) * (1 - dirt);
      const exposed = Math.min(1, loss + 0.23 * edge);
      rgb.data[i] = value * (1 - exposed) + exposed * (169 + 68 * g);
      rgb.data[i + 1] = 0.83 * value * (1 - exposed) + exposed * (136 + 80 * g);
      rgb.data[i + 2] = 0.71 * value * (1 - exposed) + exposed * (111 + 77 * g);
      rgb.data[i + 3] = 255;
      channels.data[i] = 101 + 40 * g + 23 * n + 12 * rand() - loss * 42;
      channels.data[i + 1] = 186 - g * 94 + 50 * n + 64 * loss - 43 * edge;
      channels.data[i + 2] = 0;
      channels.data[i + 3] = 255;
    }
  }
  dye.putImageData(rgb, 0, 0);
  relief.putImageData(channels, 0, 0);
  // Register each crack in the albedo, bump and roughness channels. A
  // tapered opening splits into smaller branches along the wood fibres.
  function split(x: number, y: number, dx: number, dy: number, w: number, branch = false) {
    const steps = Math.max(3, Math.floor(Math.hypot(dx, dy) / 3));
    const sides = [[], []] as [number, number][][];
    let wander = 0;
    const length = Math.hypot(dx, dy);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      wander = 0.86 * wander + (rand() - 0.5) * Math.min(4, w);
      const qx = x + dx * t - (wander * dy) / length;
      const qy = y + dy * t + (wander * dx) / length;
      const width = w * (1 - t ** 0.88) * (0.49 + 0.19 * rand()) + 0.08;
      sides[0]!.push([qx - (dy * width) / length, qy + (dx * width) / length]);
      sides[1]!.push([qx + (dy * width) / length, qy - (dx * width) / length]);
      if (!branch && j === Math.ceil(0.36 * steps))
        split(qx, qy, -0.52 * dx, dy * 0.11, w * 0.39, true);
    }
    const path = new Path2D();
    for (const [px, py] of sides[0]!.concat(sides[1]!.reverse())) path.lineTo(px, py);
    path.closePath();
    for (const ctx of [dye, relief]) {
      ctx.lineWidth = Math.max(0.4, w * 0.47);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = ctx === dye ? '#ffcd8186' : '#bfe100ab';
      ctx.stroke(path);
      ctx.fillStyle = ctx === dye ? '#241207ec' : '#0cf500ed';
      ctx.fill(path);
    }
  }
  const main = [
    [0.164, -0.052, -0.044],
    [0.237, -0.053, -0.081],
    [0.21, -0.055, -0.059],
    [-0.18, 0.076, -0.084],
    [-0.194, 0.047, -0.044],
    [0.16, -0.053, -0.066],
  ];
  for (const [index, rail] of rails.entries()) {
    const length = rail.length - 0.021;
    const sx = size / length,
      sy = strip * topScale;
    const center = strip * (index + 0.5);
    for (let j = 0; j < 390; j++) {
      const x = rand() * size;
      const y = center + strip * 0.907 * (rand() - 0.5);
      const span = 2 + rand() ** 5 * 118;
      const angle = (rand() - 0.5) * (j % 13 === 0 ? 2.45 : 0.32);
      const w = 0.3 + rand() ** 4 * 1.76;
      const path = new Path2D();
      path.moveTo(x, y);
      for (let k = 1; k <= 8; k++)
        path.lineTo(
          x + (span * Math.cos(angle) * k) / 8,
          y + (span * Math.sin(angle) * k) / 8 + rand() * 0.84,
        );
      const bright = rand() < 0.52;
      for (const ctx of [dye, relief]) {
        ctx.lineWidth = w;
        ctx.strokeStyle = ctx === dye ? (bright ? '#ffe9b680' : '#1907079a') : '#46ed009d';
        ctx.stroke(path);
      }
    }
    const [x, dx, dy] = main[index]!;
    split(size * 0.5 + x! * sx, center + 0.055 * sy, dx! * sx, dy! * sy, 6.1);
    if (index === 3) split(0.7 * size, center - 0.055 * sy, -51, 49, 4.2);
    for (let k = 0; k < 12; k++)
      split(
        size * (0.06 + 0.85 * rand()),
        center + (0.5 - rand()) * 0.089 * sy,
        (rand() > 0.5 ? 1 : -1) * (0.014 + 0.056 * rand()) * sx,
        (rand() - 0.5) * 0.021 * sy,
        0.7 + 2.2 * rand(),
      );
  }
  const detail = tile(relief);
  const finish = m.walnut.clone();
  finish.color.set(0x71442b);
  finish.map = tile(dye, true);
  finish.bumpMap = finish.roughnessMap = detail;
  finish.bumpScale = 0.00155;
  finish.clearcoatMap = null;
  finish.clearcoatRoughnessMap = detail;
  finish.clearcoat = 0.23;
  finish.clearcoatRoughness = 0.79;
  finish.vertexColors = true;
  finish.onBeforeCompile = (shader) => {
    shader.uniforms.poreMap = { value: m.walnut.map };
    shader.fragmentShader =
      'uniform sampler2D poreMap;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        vec3 pores = texture2D(poreMap, vMapUv * vec2(8.42, 4.65)).rgb;
        diffuseColor.rgb *= .66 + .82 * pores.r;
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        // A central difference taken one texel either side remains smooth
        // in a macro view even when one texel fills many screen pixels.
        vec2 tx = vec2(1./${size}.,0.);
        float hx = texture2D(bumpMap,vBumpMapUv+tx).r-texture2D(bumpMap,vBumpMapUv-tx).r;
        float hy = texture2D(bumpMap,vBumpMapUv+tx.yx).r-texture2D(bumpMap,vBumpMapUv-tx.yx).r;
        vec2 grad = vec2(hx,hy) * (.5*bumpScale/tx.x);
        vec2 spacing = vec2(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
        vec2 height = vec2(dot(grad,dFdx(vBumpMapUv)),dot(grad,dFdy(vBumpMapUv)));
        height += vec2(dFdx(pores.r),dFdy(pores.r)) * .000026;
        vec2 slope = height / max(spacing,vec2(.000042));
        normal = perturbNormalArb(-vViewPosition,normal,clamp(slope,-.56,.56),faceDirection);
      `,
        )
        .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal = normal;');
  };
  return finish;
}
