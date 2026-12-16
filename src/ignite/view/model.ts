import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noiseMap } from './resources.ts';
import { random } from '../sim/table.ts';
export function surface(
  color: number,
  roughness: number,
  metalness = 0,
  texture?: T.Texture,
  bump = 0,
) {
  return new T.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...(texture ? { map: texture, bumpMap: texture, bumpScale: bump, roughnessMap: texture } : {}),
  });
}
export function materials() {
  const wood = noiseMap(1024, 'wood'),
    leather = noiseMap(512, 'leather'),
    stone = noiseMap(1024, 'stone'),
    rope = noiseMap(256, 'rope');
  const walnut = new T.MeshPhysicalMaterial({
    color: 0x865235,
    roughness: 0.46,
    metalness: 0.1,
    map: wood,
    bumpMap: wood,
    bumpScale: 0.00017,
    roughnessMap: wood,
    clearcoat: 0.65,
    clearcoatRoughness: 0.24,
  });
  const hide = surface(0x542c1a, 0.96, 0.02, leather, 0.00065);
  const brass = surface(0xf3cb82, 0.31, 0.76),
    black = surface(0x1e1a18, 0.36, 0.33),
    tread = surface(0xcc9d62, 0.85);
  const oak = surface(0x472d20, 0.78, 0.03, wood, 0.00062);
  const cord = surface(0xb8834d, 1, 0.01, rope, 0.00076);
  const concrete = surface(0x464646, 0.98, 0.05, stone, 0.002);
  const maple = wood.clone();
  maple.center.set(0.5, 0.5);
  maple.rotation = Math.PI / 2;
  maple.repeat.set(1, 0.32);
  const ash = surface(0xffd69a, 0.52, 0.005, maple, 0.00012);
  const pearl = surface(0xffefd1, 0.22, 0.35);
  return {
    walnut,
    brass,
    black,
    tread,
    oak,
    cord,
    concrete,
    ash,
    pearl,
    hide,
    wood,
    stone,
    leather,
  };
}
export type Materials = ReturnType<typeof materials>;
export function mesh(
  parent: T.Object3D,
  geom: T.BufferGeometry,
  mat: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const obj = new T.Mesh(geom, mat);
  obj.position.set(x, y, z);
  parent.add(obj);
  obj.castShadow = obj.receiveShadow = true;
  return obj;
}
export function box(
  parent: T.Object3D,
  mat: T.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  r = 0.002,
) {
  return mesh(
    parent,
    r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
    mat,
    x,
    y,
    z,
  );
}
export function line(
  parent: T.Object3D,
  mat: T.Material,
  points: T.Vector3[],
  r: number,
  segments = 8,
) {
  const path = new T.CatmullRomCurve3(points);
  return mesh(
    parent,
    new T.TubeGeometry(path, Math.max(1, points.length - 1), r, segments, false),
    mat,
  );
}
export function stitch(
  parent: T.Object3D,
  mat: T.Material,
  curve: T.Curve<T.Vector3>,
  count: number,
  r = 0.00052,
) {
  for (let i = 0; i < count; i++) {
    const a = curve.getPointAt((i + 0.035) / count),
      b = curve.getPointAt((i + 0.965) / count);
    const middle = a.clone().lerp(b, 0.5);
    a.y -= 0.0011;
    b.y -= 0.0011;
    const path = new T.QuadraticBezierCurve3(a, middle.setY(middle.y + 0.0016), b);
    mesh(parent, new T.TubeGeometry(path, 6, r, 7, false), mat);
  }
}
// Bake the static pieces into one draw per finish, keeping the deformable geometry separate.
export function bake(parent: T.Group) {
  parent.updateMatrixWorld(true);
  const inv = parent.matrixWorld.clone().invert();
  const groups = new Map<T.Material, T.BufferGeometry[]>();
  parent.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material.isShaderMaterial) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const arr = groups.get(o.material) || [];
    groups.set(o.material, arr);
    arr.push(g);
  });
  const remove: T.Object3D[] = [];
  parent.traverse((o) => {
    if (o instanceof T.Mesh && !o.material.isShaderMaterial) remove.push(o);
  });
  for (const o of remove) o.removeFromParent();
  for (const [mat, geoms] of groups) {
    const geo = mergeGeometries(geoms);
    mesh(parent, geo, mat);
    for (const g of geoms) g.dispose();
  }
}
export function studio(scene: T.Scene, renderer: T.WebGLRenderer, m: Materials) {
  const room = new T.Scene();
  room.background = new T.Color(0.062, 0.065, 0.068);
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    intensity: number,
    color: number,
  ) {
    const mat = new T.MeshBasicMaterial({
      color: new T.Color(color).multiplyScalar(intensity),
      side: T.DoubleSide,
    });
    const o = mesh(room, new T.PlaneGeometry(w, h), mat, x, y, z);
    o.lookAt(0, 0, 0);
  }
  panel(-0.55, 1.68, -0.65, 2.18, 0.72, 7, 0xfff4df);
  panel(0.84, 1.68, 0.5, 1.64, 0.244, 5, 0xffffff);
  panel(-3.4, 1.14, 0.2, 3.2, 2.4, 1.8, 0xdaeaff);
  panel(1, 0.82, -3.5, 3.8, 0.19, 4, 0xffca94);
  panel(3.4, 0.73, -0.2, 0.62, 2.5, 4, 0xffffff);
  // One-sided diffusers are visible from the playing area. The overhead rig
  // can be crossed by an inspection camera without obscuring a plan view.
  function diffuser(
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    ax: number,
    ay: number,
    intensity: number,
    tint: number,
  ) {
    const mat = new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(intensity) });
    const plane = mesh(scene, new T.PlaneGeometry(w, h), mat, x, y, z);
    plane.rotation.set(ax, ay, 0);
    plane.castShadow = plane.receiveShadow = false;
  }
  diffuser(2.18, 0.72, -0.55, 1.68, -0.65, Math.PI / 2, 0, 6, 0xfff4df);
  diffuser(1.64, 0.244, 0.84, 1.68, 0.5, Math.PI / 2, 0, 5, 0xffffff);
  diffuser(3.8, 0.19, 1, 0.82, -3.5, 0, 0, 3.8, 0xffca94);
  for (let i = 0; i < 3; i++)
    diffuser(1.02, 1.65, -3.4, 1.52, 0.2 + (i - 1) * 1.07, 0, Math.PI * 0.5, 2, 0xdaeaff);
  diffuser(0.62, 1.25, 3.4, 1.4, -0.2, 0, -Math.PI * 0.5, 3.5, 0xffffff);
  function environment() {
    const gen = new T.PMREMGenerator(renderer);
    const target = gen.fromScene(room, 0.018, 0.1, 10);
    scene.environment = target.texture;
    gen.dispose();
    room.children.forEach((o) => {
      if (o instanceof T.Mesh) {
        o.material.dispose();
        o.geometry.dispose();
      }
    });
    return target;
  }
  let env = environment();
  function restore() {
    env.dispose();
    env = environment();
  }
  scene.environmentIntensity = 0.68;
  const hemi = new T.HemisphereLight(0xfff9f2, 0xdfb593, 0.45);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff0d7, 2.04);
  sun.position.set(-1.9, 3.74, -1.92);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -2.1,
    right: 2.1,
    top: 2,
    bottom: -2,
    near: 0.2,
    far: 8,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.0007;
  sun.shadow.bias = -0.00009;
  scene.add(sun);
  const kicker = new T.DirectionalLight(0xe4efff, 0.95);
  kicker.position.set(3, 2, 1.6);
  scene.add(kicker);
  scene.background = new T.Color(0x282421);
  const floor = m.concrete;
  floor.map!.repeat.set(4, 4);
  floor.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 wp;\n' +
      s.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n wp=(modelMatrix*vec4(transformed,1.)).xyz;',
      );
    s.fragmentShader =
      'varying vec3 wp;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 vec2 dist=abs(wp.xz);
 float ao=1.-.78*exp(-dot(dist*dist,vec2(.52,1.86)));
 vec2 feet=max(dist-vec2(1.09,.49),vec2(0.))+min(dist-vec2(.71,0.),vec2(0.));
 ao*=1.-.89*exp(-length(feet)*10.);
 float light=.12+.54*exp(-dot(wp.xz,wp.xz)*.123);
 float bars=smoothstep(.35,.68,sin((wp.x+wp.z*.48)*3.1));
 light+=bars*.51*smoothstep(.4,2.,-wp.z);
 outgoingLight*=ao*light;
 #include <opaque_fragment>`,
      );
  };
  const ground = mesh(scene, new T.PlaneGeometry(18, 18), floor, 0, -0.791, 0);
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;
  const sides: T.Group[] = [];
  const wallTexture = m.stone.clone();
  wallTexture.repeat.set(0.6, 2.4);
  const plaster = surface(0x474440, 1, 0.0, wallTexture, 0.0009),
    rng = random();
  const slat = surface(0x31251c, 0.88, 0.0, m.wood, 0.002);
  for (const s of [-1, 1]) {
    const walls = new T.Group(),
      ends = new T.Group();
    sides.push(walls, ends);
    scene.add(walls, ends);
    for (let i = -5; i < 5; i++) {
      box(walls, plaster, 1.195, 5, 0.06, (i + 0.5) * 1.2, 1.69, s * 4, 0.003);
      box(ends, plaster, 0.06, 5, 1.195, s * 5, 1.69, (i + 0.5) * 1.2, 0.003);
    }
    for (let i = 0; i < 42; i++)
      box(walls, slat, 0.041, 4.87, 0.064, -3.9 + 0.067 * i, 1.66, 3.92 * s + rng() * 0.002, 0.002);
    box(walls, m.black, 10, 0.11, 0.08, 0, -0.74, s * 3.94);
    for (const section of [walls, ends]) {
      bake(section);
      section.children.forEach((o) => {
        o.castShadow = false;
      });
    }
  }
  const ceiling = mesh(scene, new T.PlaneGeometry(10, 8), m.black, 0, 4.14, 0);
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.castShadow = false;
  const cutaway = (p: T.Vector3) => {
    ground.visible = p.y > -0.79;
    sides[0]!.visible = p.z > -3.88;
    sides[2]!.visible = p.z < 3.88;
    sides[1]!.visible = p.x > -4.95;
    sides[3]!.visible = p.x < 4.95;
  };
  scene.fog = new T.FogExp2(0x403b36, 0.06);
  return {
    sun,
    get env() {
      return env;
    },
    cutaway,
    restore,
  };
}
