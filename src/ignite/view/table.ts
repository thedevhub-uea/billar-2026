import { carvedRail, inlays, fittings, trestle } from './antique.ts';
import { railFinish } from './rail-finish.ts';
import { tape } from './wear.ts';
import * as T from 'three';
import { X, Z, rails, pockets, holeRadius, type Rail } from '../sim/table.ts';
import { textile } from './baize.ts';
import { box, bake, mesh, line, stitch, type Materials } from './model.ts';
import type { Globals } from './uniforms.ts';
const V = T.Vector3;
function cushion(rail: Rail) {
  const profile = [
    [0.042, 0.002],
    [0.028, 0.002],
    [0.004, 0.03],
    [0.0007, 0.033],
    [0, 0.0363],
    [0.0007, 0.039],
    [0.0024, 0.041],
    [0.005, 0.042],
    [0.021, 0.044],
    [0.042, 0.044],
    [0.046, 0.043],
    [0.046, 0.001],
    [0.042, 0.002],
  ];
  const verts = [],
    indices = [],
    n = profile.length,
    steps = 260;
  for (let k = 0; k <= steps; k++)
    for (let j = 0; j < n; j++) {
      const [z, y] = profile[j]!,
        l = rail.length / 2;
      const a = -l - (rail.left * z!) / 0.045,
        b = l + (rail.right * z!) / 0.045;
      verts.push(a + ((b - a) * k) / steps, y!, z!);
      const i = k * n + j;
      if (j < n - 1 && k < steps) indices.push(i, i + n, i + 1, i + n, i + n + 1, i + 1);
    }
  for (let j = 1; j < n - 1; j++) {
    const a = steps * n;
    indices.push(0, j + 1, j, a, a + j, a + j + 1);
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}
function railAssembly(
  parent: T.Group,
  r: Rail,
  i: number,
  m: Materials,
  g: Globals,
  finish: T.MeshPhysicalMaterial | null,
) {
  const obj = new T.Group();
  obj.position.copy(r.center);
  obj.rotation.y = Math.atan2(r.out.x, r.out.z);
  parent.add(obj);
  const l = r.length - 0.021;
  mesh(obj, cushion(r), textile(g, i));
  if (finish) carvedRail(obj, finish, i, l);
  else box(obj, m.walnut, l, 0.087, 0.113, 0, 0.001, 0.1, 0.007);
  box(obj, m.black, l - 0.001, 0.005, 0.107, 0, -0.044, 0.101, 0.0015);
  box(obj, m.brass, l - 0.003, 0.002, 0.107, 0, -0.048, 0.101, 0.0008);
  box(obj, m.walnut, l - 0.004, 0.103, 0.071, 0, -0.101, 0.114, 0.005);
  box(obj, m.oak, l - 0.009, 0.021, 0.063, 0, -0.159, 0.11, 0.004);
  box(obj, m.brass, l - 0.007, 0.003, 0.006, 0, -0.135, 0.147, 0.001);
  box(obj, m.brass, l - 0.003, 0.001, 0.002, 0, 0.0443, 0.055, 0.0004);
  box(obj, m.brass, l - 0.003, 0.001, 0.001, 0, 0.0443, 0.143, 0.0003);
  if (finish) inlays(obj, m);
  else
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.3175;
      const d = new T.Shape();
      d.moveTo(0, 0.015);
      d.lineTo(0.007, 0);
      d.lineTo(0, -0.015);
      d.lineTo(-0.007, 0);
      d.closePath();
      for (const a of [1, 0.75]) {
        const marker = mesh(
          obj,
          new T.ShapeGeometry(d),
          a === 1 ? m.brass : m.pearl,
          x,
          0.04463 + (1 - a) * 0.0004,
          0.099,
        );
        marker.rotation.x = -Math.PI * 0.5;
        marker.scale.setScalar(a);
      }
    }
  for (const s of [-1, 1]) {
    const stud = mesh(
      obj,
      new T.CylinderGeometry(0.006, 0.006, 0.003, 32),
      m.brass,
      s * (l * 0.5 - 0.034),
      -0.09,
      0.15,
    );
    stud.rotation.x = Math.PI / 2;
    box(obj, m.black, 0.007, 0.0008, 0.0005, stud.position.x, -0.09, 0.1516, 0.0001).rotation.z =
      s * 0.64;
  }
}
function cap(parent: T.Group, p: T.Vector3, m: Materials, worn: boolean) {
  const corner = p.x !== 0,
    obj = new T.Group();
  parent.add(obj);
  obj.position.copy(p);
  obj.rotation.y = Math.atan2(Math.sign(p.x), Math.sign(p.z));
  const arc = (r: number, y: number, a: number, b: number, count = 96) =>
    Array.from({ length: count + 1 }, (_, i) => {
      const t = a + ((b - a) * i) / count;
      return new V(r * Math.sin(t), y, r * Math.cos(t));
    });
  const limit = corner ? 2.32 : 1.575;
  const profile = [
    [-0.04, 0.073],
    [-0.04, 0.067],
    [0.034, 0.066],
    [0.041, 0.0665],
    [0.045, 0.069],
    [0.047, 0.073],
    [0.048, 0.077],
    [0.048, corner ? 0.14 : 0.105],
    [0.047, corner ? 0.144 : 0.11],
    [0.043, corner ? 0.148 : 0.114],
    [0.039, corner ? 0.149 : 0.115],
    [-0.025, corner ? 0.149 : 0.115],
    [-0.032, corner ? 0.143 : 0.112],
    [-0.033, 0.074],
  ];
  if (worn) for (const row of profile) row[1] = Math.min(0.077, row[1]!);
  const geo = new T.LatheGeometry(
    profile.map(([y, r]) => new T.Vector2(r, y)),
    144,
    -limit,
    limit * 2,
  );
  // The leather wrap is open toward the playing surface.
  const leather = m.hide;
  leather.side = T.DoubleSide;
  mesh(obj, geo, leather);
  line(obj, m.hide, arc(0.071, 0.046, -limit, limit), 0.0025, 10);
  line(obj, m.hide, arc(0.067, -0.033, -Math.PI, Math.PI), 0.005, 10);
  mesh(obj, new T.CylinderGeometry(0.0659, 0.0658, 0.032, 128, 1, true), m.hide, 0, -0.0166);
  line(obj, m.hide, arc(0.066, -0.0017, -Math.PI, Math.PI), 0.00205, 10);
  for (const s of [-1, 1]) {
    const phi = s * limit;
    const cross = new T.Shape();
    for (const [y, r] of profile)
      if (y === profile[0]![0]! && r === profile[0]![1]!) cross.moveTo(r, y);
      else cross.lineTo(r!, y!);
    cross.closePath();
    const end = mesh(obj, new T.ShapeGeometry(cross), m.hide);
    end.rotation.y = phi - Math.PI / 2;
  }

  if (worn) fittings(obj, m, corner, limit);
  else
    for (const r of [0.077, corner ? 0.138 : 0.104]) {
      const path = new T.CatmullRomCurve3(arc(r, 0.048, -limit + 0.02, limit - 0.02));
      stitch(obj, m.tread, path, Math.round((r * limit * 2) / 0.0065), 0.00065);
    }
  const radius = corner ? 0.15 : 0.116;
  if (!worn)
    for (let i = -1; i <= 1; i++) {
      const a = i * (corner ? 1.12 : 0.84);
      const pos = arc(radius, 0.004, a, a, 1)[0]!;
      const bolt = mesh(obj, new T.SphereGeometry(0.0053, 16, 12), m.brass, pos.x, pos.y, pos.z);
      bolt.scale.set(1, 1, 0.62);
      bolt.rotation.y = a;
    }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const ring = mesh(
      obj,
      new T.TorusGeometry(0.006, 0.00145, 8, 18),
      m.brass,
      0.067 * Math.sin(a),
      -0.036,
      0.067 * Math.cos(a),
    );
    ring.rotation.y = a;
  }
}
export function table(scene: T.Scene, g: Globals, m: Materials, worn = false) {
  const group = new T.Group();
  scene.add(group);
  const shape = new T.Shape();
  // Revolve the slate plan into XZ after cutting six real openings.
  const a = X + 0.095,
    b = Z + 0.113;
  shape.moveTo(-a, -b);
  shape.lineTo(-a, b);
  shape.lineTo(a, b);
  shape.lineTo(a, -b);
  shape.closePath();
  for (const p of pockets) {
    const hole = new T.Path();
    hole.absarc(p.x, -p.z, holeRadius, 0, Math.PI * 2, false);
    shape.holes.push(hole);
  }
  const slate = mesh(
    group,
    new T.ExtrudeGeometry(shape, { depth: 0.031, bevelEnabled: false, curveSegments: 96 }),
    m.oak,
    0,
    -0.0316,
    0,
  );
  slate.rotation.x = -Math.PI / 2;
  const bed = mesh(group, new T.ShapeGeometry(shape, 96), textile(g), 0, 0.000004, 0);
  bed.rotation.x = -Math.PI / 2;
  bed.castShadow = false;
  const finish = worn ? railFinish(m) : null;
  rails.forEach((r, i) => railAssembly(group, r, i, m, g, finish));
  for (const p of pockets) cap(group, p, m, worn);
  box(group, m.oak, 2.38, 0.13, 1.121, 0, -0.097, 0, 0.009);
  if (worn) {
    trestle(group, m);
    bake(group);
    tape(group, m.leather, g);
    return group;
  }
  for (const s of [-1, 1]) {
    const leg = new T.Group();
    leg.position.x = s * 0.9;
    group.add(leg);
    box(leg, m.oak, 0.34, 0.58, 0.96, 0, -0.458, 0, 0.029);
    box(leg, m.black, 0.37, 0.036, 1, 0, -0.178, 0, 0.01);
    box(leg, m.brass, 0.36, 0.006, 0.988, 0, -0.2, 0, 0.002);
    box(leg, m.brass, 0.34, 0.009, 0.966, 0, -0.731, 0, 0.002);
    box(leg, m.black, 0.357, 0.056, 0.98, 0, -0.762, 0, 0.008);
    for (let i = -8; i <= 8; i++)
      box(leg, m.walnut, 0.026, 0.495, 0.026, 0.167 * s, -0.467, i * 0.05, 0.008);
    for (let i = -1; i <= 1; i += 2)
      box(leg, m.walnut, 0.29, 0.49, 0.013, 0, -0.468, 0.478 * i, 0.005);
  }
  box(group, m.oak, 1.68, 0.17, 0.22, 0, -0.445, 0, 0.013);
  bake(group);
  return group;
}
