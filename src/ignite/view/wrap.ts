import * as T from 'three';
import { timber, assignTimber } from './cue-timber.ts';
import { random } from '../sim/table.ts';
import { line, mesh, surface, bake, type Materials } from './model.ts';

export function wrappedCue(parent: T.Group, m: Materials) {
  const group = new T.Group(),
    rand = random(492);
  parent.add(group);
  const turned = (a: number, b: number, r: number, s: number, mat: T.Material) =>
    mesh(group, new T.CylinderGeometry(s, r, b - a, 96), mat, 0, (a + b) * 0.5);
  const cloth = surface(0x847e69, 1, 0, m.leather, 0.00039);
  cloth.roughnessMap = null;
  cloth.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
 #include <map_fragment>
 vec2 t=vMapUv;
 float k=sin(t.x*891.+.55*sin(t.y*55.))*cos(t.y*1031.);
 float edge=smoothstep(.018,.081,t.y)*(1.-smoothstep(.247,.3,t.y));
 diffuseColor.rgb*=.69+.38*edge+.24*k*(1.-smoothstep(.001,.008,fwidth(t.x)));
 float wax=sin(t.x*1.35+.3*sin(t.y*23.))+.55*sin(t.x*3.1+t.y*5.);
 diffuseColor.rgb*=.83+.27*wax+.14*sin(t.x*9.);
 diffuseColor.rgb*=mix(vec3(1.,.93,.86),vec3(.92,1.,1.02),smoothstep(-.8,.85,wax));
 `,
    );
  };
  const trim = surface(0x3e382e, 0.96, 0, m.leather, 0.00027);
  const thread = surface(0x948975, 0.94, 0, m.leather, 0.00021);
  const end = 1.168,
    start = 0.867;
  const ivory = m.pearl.clone();
  ivory.color.set(0xffecc7);
  ivory.map = m.leather;
  ivory.roughnessMap = null;
  ivory.roughness = 0.49;
  ivory.metalness = 0;
  ivory.bumpScale = 0.000096;
  ivory.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 uvIvory = vMapUv;
      float pore = texture2D(map, uvIvory).r - .7;
      float rub = texture2D(map, uvIvory*.47).g - .7;
      float rim = min(uvIvory.y,1.-uvIvory.y);
      float score = sin(uvIvory.y*335.+.12*sin(uvIvory.x*25.))*(1.-smoothstep(.002,.021,fwidth(uvIvory.y)));
      diffuseColor.rgb *= .967 + .28*pore + .014*score - .25*(1.-smoothstep(.005,.042,rim));
      float residue = (1.-smoothstep(.004,.19,uvIvory.y)) * clamp(.14-1.6*rub-1.3*pore,0.,.68);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12,.22,.33), residue);
      `,
    );
  };
  const collar = new T.LatheGeometry(
    [
      [0.0061, 0.005],
      [0.00624, 0.00504],
      [0.00628, 0.00514],
      [0.00645, 0.0278],
      [0.0064, 0.02794],
      [0.00629, 0.028],
    ].map(([r, y]) => new T.Vector2(r, y)),
    96,
  );
  const texCoord = collar.attributes.uv;
  for (let i = 0; i < texCoord!.count; i++)
    texCoord!.setY(i, (collar.attributes.position!.getY(i) - 0.005) / 0.023);
  mesh(group, collar, ivory);
  turned(0.028, 0.029, 0.00645, 0.00648, m.hide);
  const finish = timber(m.wood);
  assignTimber(turned(0.029, start, 0.00648, 0.0121, finish), false);
  turned(start, end, 0.0121, 0.01395, trim);
  const radius = (y: number) => 0.0121 + (0.00185 * (y - start)) / (end - start);
  const polar = (y: number, a: number, d: number) =>
    new T.Vector3((radius(y) + d) * Math.cos(a), y, (radius(y) + d) * Math.sin(a));
  // A continuous helical ribbon with rolled selvage and an irregular overlap.
  const turns = 15,
    pitch = (end - start) / turns,
    steps = turns * 80,
    rows = 20;
  const geo = new T.BufferGeometry(),
    verts = [],
    indices = [],
    uv = [];
  const path = (i: number, j: number) => {
    const a = (i / 80) * Math.PI * 2,
      t = j / rows,
      advance = a + t * 2 * Math.PI;
    const y = Math.min(
      end,
      Math.max(
        start,
        start +
          (i / 80 + t * 1.05 - 1) * pitch +
          0.00039 * Math.sin(1.7 * advance) +
          0.00193 * Math.sin(0.371 * advance) +
          0.00074 * Math.cos(0.27 * advance),
      ),
    );
    const roll = 0.00041 * Math.exp(-((t - 0.09) ** 2) * 180) + 0.00016 * Math.sin(t * 5);
    const ripple = 0.000083 * Math.sin(3 * a + 9 * t) + 0.000044 * Math.sin(17 * a + 29 * t);
    return polar(y, a, 0.00044 + roll + ripple);
  };
  for (let i = 0; i <= steps + 80; i++)
    for (let j = 0; j <= rows; j++) {
      verts.push(...path(i, j).toArray());
      uv.push(i / 80, (j / rows) * 0.3);
      const n = i * (rows + 1) + j;
      if (i && j) indices.push(n - rows - 2, n - rows - 1, n, n - rows - 2, n, n - 1);
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  cloth.side = T.DoubleSide;
  mesh(group, geo, cloth);
  for (let i = 0; i < turns; i++) {
    const k = i * 80 + 80;
    line(
      group,
      trim,
      Array.from({ length: 81 }, (_, j) => path(k + j, 1)),
      0.00025,
    );
    for (let j = 0; j < 20; j++) {
      const first = k + 4 * j;
      line(
        group,
        thread,
        [
          path(first, 3),
          path(first + 1.4, 3).add(new T.Vector3(0, 0.00013, 0)),
          path(first + 2.6, 3),
        ],
        0.000088,
        5,
      );
    }
    for (let j = 0; j < 32; j++) {
      const p = path(k + rand() * 80, 2),
        dir = new T.Vector3(p.x, 0, p.z).normalize();
      const loose = 0.00023 + rand() ** 5 * 0.0023;
      line(
        group,
        thread,
        [
          p,
          p
            .clone()
            .addScaledVector(dir, loose)
            .add(new T.Vector3(0, 0.00052, 0)),
          p
            .clone()
            .addScaledVector(dir, loose * 0.68)
            .add(new T.Vector3(0.0005, 0.0011, 0.00038)),
        ],
        0.000033 + rand() * 0.000032,
        4,
      );
    }
  }
  for (const y of [0.943, 1.08]) {
    const pts = Array.from({ length: 121 }, (_, i) =>
      polar(y - (i * 0.046) / 120, (i * Math.PI) / 60, 0.00087),
    );
    line(group, trim, pts, 0.00067);
  }
  assignTimber(turned(end, 1.392, 0.0143, 0.0154, finish), true);
  turned(1.392, 1.441, 0.0154, 0.0156, m.brass);
  for (const y of [start, end, 1.392, 1.437]) {
    const r = y === start ? 0.01293 : y === end ? 0.01476 : 0.01571;
    turned(y - 0.001, y + 0.001, r, r, m.hide);
  }
  const pts = [
    [0.01555, 1.441],
    [0.01555, 1.454],
    [0.0144, 1.461],
    [0.011, 1.466],
    [0.005, 1.469],
    [0, 1.47],
  ];
  mesh(
    group,
    new T.LatheGeometry(
      pts.map(([r, y]) => new T.Vector2(r, y)),
      96,
    ),
    m.black,
  );
  for (let i = 0; i < 9; i++) {
    const a = rand() * 6.28,
      y = 1.19 + rand() * 0.158;
    line(
      group,
      m.hide,
      Array.from({ length: 10 }, (_, j) => {
        const r = 0.0143 + ((y + 0.003 * j - end) * 0.0011) / (1.392 - end),
          angle = a + 0.024 * j + 0.055 * rand();
        return new T.Vector3(r * Math.cos(angle), y + 0.003 * j, r * Math.sin(angle));
      }),
      0.000125,
      5,
    );
  }
  bake(group);
}
