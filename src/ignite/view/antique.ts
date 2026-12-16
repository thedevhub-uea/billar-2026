import type { Globals } from './uniforms.ts';
import { reflectBalls } from './brass.ts';
import * as T from 'three';
import { railV } from './rail-finish.ts';
import { random } from '../sim/table.ts';
import { box, mesh, line, surface, type Materials } from './model.ts';
import { canvas, tile, noiseMap } from './resources.ts';
const V = T.Vector3;
function weathered(kind: 'wood' | 'brass') {
  const wood = kind === 'wood',
    size = 1024,
    rand = random(wood ? 123 : 424);
  const source = noiseMap(size, wood ? 'wood' : 'stone');
  const c = canvas(size),
    relief = canvas(size),
    finish = canvas(size);
  c.drawImage(source.image, 0, 0);
  const img = c.getImageData(0, 0, size, size),
    h = relief.createImageData(size, size),
    f = finish.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = img.data[i]! / 255;
    const oxide = wood ? 0 : Math.min(1, Math.max(0, (0.59 - n) * 6));
    const v = wood ? 58 + n * 169 : 76 + 171 * n;
    img.data[i] = v * (1 - 0.64 * oxide);
    img.data[i + 1] = v * (0.83 - 0.22 * oxide);
    img.data[i + 2] = v * (0.68 + 0.13 * oxide);
    h.data[i] = h.data[i + 1] = h.data[i + 2] = 112 + n * 34 + rand() * 12;
    f.data[i] = f.data[i + 1] = f.data[i + 2] = wood ? 209 - n * 88 : 172 - n * 88 + oxide * 83;
    h.data[i + 3] = f.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  relief.putImageData(h, 0, 0);
  finish.putImageData(f, 0, 0);
  for (let i = 0; i < 1650; i++) {
    const x = rand() * size,
      y = rand() * size,
      len = 2 + rand() ** 5 * (wood ? 125 : 68),
      angle = (rand() - 0.5) * (wood ? 0.43 : 6.28);
    const path = new Path2D();
    path.moveTo(x, y);
    for (let j = 1; j <= 6; j++)
      path.lineTo(
        x + ((len * j) / 6) * Math.cos(angle),
        y + ((len * j) / 6) * Math.sin(angle) + rand() * 0.95,
      );
    const width = 0.24 + rand() ** 4 * 1.6;
    for (const ctx of [c, relief, finish]) {
      ctx.lineWidth = width;
      ctx.strokeStyle =
        ctx === c
          ? rand() < 0.52
            ? '#ffdda249'
            : '#230e0861'
          : ctx === relief
            ? '#352318a0'
            : '#fafafaab';
      ctx.stroke(path);
    }
  }
  source.dispose();
  return { map: tile(c, true), bumpMap: tile(relief), roughnessMap: tile(finish) };
}
export function antique(m: Materials, g: Globals): Materials {
  const grain = weathered('wood'),
    metal = weathered('brass');
  const walnut = new T.MeshPhysicalMaterial({
    ...grain,
    color: 0x78462e,
    bumpScale: 0.00125,
    roughness: 0.96,
    clearcoat: 0.13,
    clearcoatRoughness: 0.44,
    clearcoatMap: grain.map,
  });
  const brass = new T.MeshStandardMaterial({
    ...metal,
    color: 0xc3a072,
    roughness: 0.96,
    metalness: 0.8,
    bumpScale: 0.0006,
    side: T.DoubleSide,
  });
  reflectBalls(brass, g);
  const oak = new T.MeshStandardMaterial({
    ...grain,
    color: 0x724332,
    roughness: 1,
    bumpScale: 0.0012,
  });
  const pearl = surface(0xffedc4, 0.33, 0.18, m.leather, 0.00005);
  pearl.roughnessMap = null;
  pearl.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 nacre = vMapUv * 37.;
      float pits = texture2D(map,nacre*.4).r-.71;
      float layer = sin(13.*nacre.x+6.*nacre.y+cos(nacre.y*12.)+pits*.9);
      float glint = dot(normalize(vViewPosition),normalize(vNormal));
      vec3 shell = mix(vec3(.84,.72,.56),vec3(.78,.89,.97),.5+.45*sin(glint*12.+layer*1.1));
      diffuseColor.rgb *= shell*(.99+.25*pits+.041*layer);
    `,
    );
  };
  const cord = surface(0xb29b76, 1, 0, m.cord.map!, 0.001);
  cord.vertexColors = true;
  return {
    ...m,
    walnut,
    brass,
    oak,
    cord,
    hide: surface(0x30231c, 0.99, 0, m.leather, 0.00072),
    pearl,
    tread: surface(0xb78956, 0.65, 0.38),
  };
}

export function inlays(obj: T.Group, m: Materials) {
  for (const x of [-0.3175, 0, 0.3175]) {
    const shape = new T.Shape();
    shape.moveTo(0, 0.018);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      for (const [u, v] of [
        [0.006, 0.01],
        [0.01, 0.01],
        [0.01, 0.006],
        [0.018, 0],
      ])
        shape.lineTo(u! * Math.cos(a) + v! * Math.sin(a), v! * Math.cos(a) - u! * Math.sin(a));
    }
    shape.closePath();
    for (const scale of [1, 0.84]) {
      const g = new T.ExtrudeGeometry(shape, {
        depth: 0.002,
        bevelSegments: 3,
        bevelThickness: 0.00016,
        bevelSize: 0.00027,
      });
      const mark = mesh(
        obj,
        g,
        scale === 1 ? m.black : m.pearl,
        x,
        0.04256 + (1 - scale) * 0.0015,
        0.099,
      );
      mark.rotation.x = -Math.PI / 2;
      mark.scale.set(scale, scale, 1);
    }
  }
}

export function fittings(obj: T.Group, m: Materials, corner: boolean, limit: number) {
  // Rounded outside corner, straight shoulders flush with the two stiles.
  // Shape coordinates use -Z because the plate is extruded up from the apron.
  const outline = new T.Shape();
  const inside = 0.073;
  const project = (x: number, z: number) =>
    corner ? new T.Vector2((x - z) * Math.SQRT1_2, -(x + z) * Math.SQRT1_2) : new T.Vector2(x, -z);
  const start = project(corner ? -0.115 : -0.099, corner ? 0.003 : 0);
  outline.moveTo(start.x, start.y);
  const edge = (x: number, z: number) => {
    const p = project(x, z);
    outline.lineTo(p.x, p.y);
  };
  if (corner) {
    edge(-0.115, 0.131);
    for (let i = 0; i <= 48; i++) {
      const a = ((i / 48) * Math.PI) / 2;
      edge(0.039 + 0.092 * Math.sin(a), 0.039 + 0.092 * Math.cos(a));
    }
    edge(0.131, -0.115);
    edge(0.003, -0.115);
  } else {
    edge(-0.099, 0.111);
    edge(0.099, 0.111);
    edge(0.099, 0);
  }
  const lip = [];
  for (let i = 0; i <= 128; i++) {
    const a = limit * (1 - i / 64);
    outline.lineTo(inside * Math.sin(a), -inside * Math.cos(a));
    lip.push(new V(0.078 * Math.sin(a), 0.048, 0.078 * Math.cos(a)));
  }
  outline.closePath();
  const plate = new T.ExtrudeGeometry(outline, {
    depth: 0.077,
    bevelSegments: 5,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    curveSegments: 48,
  });
  const uv = plate.attributes.uv;
  const angle = obj.rotation.y;
  for (let i = 0; i < uv!.count; i++)
    uv!.setXY(
      i,
      uv!.getX(i) * 3.1 + 0.5 + 0.237 * Math.sin(angle - 0.7854),
      uv!.getY(i) * 3.1 + 0.5 + 0.244 * (Math.cos(angle) - 0.707),
    );
  mesh(obj, plate, m.brass, 0, -0.031, 0).rotation.x = -Math.PI / 2;
  line(obj, m.tread, lip, 0.0015, 10);
  for (const s of [-1, 1]) {
    const at = project(-0.086, corner ? 0.114 : 0.082),
      x = s * Math.abs(at.x),
      z = -at.y;
    mesh(obj, new T.CylinderGeometry(0.012, 0.0128, 0.001, 48), m.hide, x, 0.04842, z);
    mesh(obj, new T.CylinderGeometry(0.009, 0.0102, 0.0019, 8), m.tread, x, 0.04925, z);
    mesh(obj, new T.CylinderGeometry(0.0065, 0.007, 0.002, 32), m.black, x, 0.0502, z);
    box(obj, m.brass, 0.011, 0.00045, 0.00145, x, 0.05128, z, 0.0002).rotation.y = s * 0.77;
  }
}

export function trestle(group: T.Group, m: Materials) {
  const profile = [
    [0, -0.789],
    [0.097, -0.789],
    [0.105, -0.779],
    [0.105, -0.75],
    [0.099, -0.74],
    [0.095, -0.735],
    [0.092, -0.726],
    [0.07, -0.708],
    [0.066, -0.691],
    [0.072, -0.681],
    [0.072, -0.671],
    [0.067, -0.666],
    [0.063, -0.658],
    [0.074, -0.584],
    [0.107, -0.473],
    [0.111, -0.441],
    [0.105, -0.422],
    [0.086, -0.401],
    [0.085, -0.392],
    [0.1, -0.386],
    [0.1, -0.373],
    [0.092, -0.367],
    [0.087, -0.352],
    [0.096, -0.331],
    [0.11, -0.317],
    [0.11, -0.289],
    [0, -0.289],
  ];
  for (const s of [-1, 1]) {
    box(group, m.walnut, 2.38, 0.129, 0.077, 0, -0.222, s * 0.489, 0.009);
    box(group, m.oak, 2.385, 0.024, 0.094, 0, -0.282, s * 0.489, 0.005);
    box(group, m.walnut, 0.092, 0.139, 1.04, s * 1.131, -0.222, 0, 0.01);
    box(group, m.oak, 0.085, 0.081, 0.87, s * 1.036, -0.616, 0, 0.012);
    for (const t of [-1, 1]) {
      const x = s * 1.036,
        z = t * 0.425;
      box(group, m.walnut, 0.245, 0.164, 0.243, x, -0.222, z, 0.013);
      mesh(
        group,
        new T.LatheGeometry(
          profile.map(([r, y]) => new T.Vector2(r, y)),
          96,
        ),
        m.oak,
        x,
        0,
        z,
      );
      for (const [y, r] of [
        [-0.748, 0.105],
        [-0.38, 0.1],
        [-0.31, 0.11],
        [-0.681, 0.071],
      ])
        mesh(group, new T.TorusGeometry(r, 0.0038, 10, 80), m.brass, x, y, z).rotation.x =
          Math.PI / 2;
      mesh(
        group,
        new T.CylinderGeometry(0.018, 0.021, 0.009, 8),
        m.brass,
        x,
        -0.222,
        t * 0.549,
      ).rotation.x = (t * Math.PI) / 2;
    }
  }
  box(group, m.walnut, 2.11, 0.102, 0.107, 0, -0.615, 0, 0.011);
}

// Rounded rail moulding, swept along the grain. Edge loss is measured in metres.
// The uninterrupted underside seats on the same spine as the studio rail.
export function carvedRail(
  group: T.Group,
  finish: T.MeshPhysicalMaterial,
  index: number,
  length: number,
) {
  const rng = random(381 + index);
  const chips = Array.from({ length: 27 }, () => ({
    x: (rng() - 0.5) * (length - 0.045),
    edge: rng() > 0.3 ? 1 : -1,
    span: 0.003 + 0.027 * rng() ** 2,
    depth: 0.00042 + 0.0058 * rng() ** 2,
  }));
  const profile = [];
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    for (let j = 0; j <= 6; j++) {
      const angle = a + (j * Math.PI) / 12;
      profile.push([
        Math.sign(Math.cos(a + 0.6)) * 0.0505 + 0.006 * Math.cos(angle),
        Math.sign(Math.sin(a + 0.6)) * 0.0375 + 0.006 * Math.sin(angle),
      ]);
    }
    if (k === 0) profile.push([0.046, 0.0435], [0.04, 0.0435], [-0.04, 0.0435], [-0.046, 0.0435]);
  }
  profile.push(profile[0]!);
  const n = profile.length,
    verts = [],
    uv = [],
    colors = [],
    faces = [];
  const steps = 640;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps,
      x = (u - 0.5) * length;
    const rough = 0.55 + 0.45 * rng();
    let inner = 0,
      outer = 0;
    for (const hit of chips) {
      const loss = Math.max(0, 1 - Math.abs(x - hit.x) / hit.span) * hit.depth * rough;
      if (hit.edge > 0) outer += loss;
      else inner += loss;
    }
    for (let j = 0; j < n; j++) {
      const [z, y] = profile[j]!;
      const loss =
        (z! > 0 ? outer : inner) *
        Math.max(0, (y! - 0.037) / 0.0065) *
        Math.max(0, Math.min(1, (Math.abs(z!) - 0.046) / 0.0045));
      const edge = Math.max(0, Math.abs(z!) - 0.049) / 0.0075;
      const rubbed = edge * edge * (0.27 + 0.17 * Math.sin(32 * u) + 0.14 * rng()) + loss * 465;
      const joint = Math.max(0, 1 - Math.min(i, steps - i) * 0.26);
      const tone = (1 - 0.57 * joint) * (1 + rubbed);
      colors.push(tone, tone * (1 + 0.25 * rubbed), tone * (1 + 0.17 * rubbed));
      verts.push(
        x,
        0.001 + y! - loss * 0.74 - 0.0007 * joint,
        0.1 + z! - Math.sign(z!) * loss * 0.88,
      );
      uv.push(0.002 + 0.996 * u, railV(y!, z!, index));
      const b = i * n + j;
      if (j && i) faces.push(b - n - 1, b - 1, b, b - n - 1, b, b - n);
    }
  }
  for (let j = 1; j < n - 2; j++) {
    const b = n * steps;
    faces.push(0, j, j + 1, b, b + j + 1, b + j);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  mesh(group, g, finish);
}
