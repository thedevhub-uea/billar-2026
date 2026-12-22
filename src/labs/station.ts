import { bridge, checkpoint, finish, barriers } from './course';
import { Particles, random } from '@ignite/sdk';
import { Three as T, material, type Stage, type BoxSpec } from '@ignite/sdk/graphics';
import { VisualStream, WorkerPool, highDetail, type Profiler } from '@ignite/sdk/performance';
import {
  IrradianceField,
  LocalReflection,
  Reflector,
  presets,
  type Preset,
} from '@ignite/sdk/rendering';
import { buildings } from './blocks';

type XYZ = [number, number, number];
export function station(
  s: Stage,
  quality: Preset,
  view: string,
  profile: Profiler,
  frozen: boolean,
) {
  const scene = s.scene,
    preset = presets[quality];
  const night = view === 'night' || view === 'volume';
  const background = new T.Color(0x243b6b);
  scene.background = background;
  scene.fog = new T.FogExp2(0x505b87, 0.021);
  const sky = new T.Mesh(
    new T.SphereGeometry(160, 48, 32),
    new T.ShaderMaterial({
      uniforms: { night: { value: night ? 1 : 0 } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;
 uniform float night;
 void main(){
 vec3 d=normalize(dir);
 float sun=distance(d,normalize(vec3(-.25,.13,-1.)));
 vec3 c=mix(vec3(.65,.29,.26),vec3(.039,.062,.2),smoothstep(-.04,.43,d.y));
 c+=vec3(1.,.51,.19)*(.26*exp(-sun*4.)+2.*(1.-smoothstep(.049,.051,sun)));
 c=mix(c,vec3(.012,.024,.094)+vec3(.035,.075,.15)*(1.-smoothstep(.0,.48,d.y)),night);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);
  s.sky.color.setHex(0x94bfff);
  s.sky.groundColor.setHex(0x7d5065);
  s.sky.intensity = 1.35;
  s.sun.position.set(-14, 17, -22);
  s.sun.color.setHex(0xffcca2);
  s.sun.intensity = night ? 0.42 : 2.3;
  if (night) {
    s.sky.intensity = 0.48;
    s.sun.color.setHex(0x7797f5);
    scene.fog.color.setHex(0x25335a);
  }
  const bounce = (x: number, z: number, rgb: XYZ) => {
    const sh = new T.SphericalHarmonics3();
    sh.coefficients[0]!.set(...rgb);
    sh.coefficients[1]!.set(...rgb).multiplyScalar(-0.4);
    return { position: new T.Vector3(x, 1.6, z), range: 14, sh };
  };
  const indirect = new IrradianceField([
    bounce(4, 4, [0.62, 0.28, 0.11]),
    bounce(4, -9, [0.55, 0.29, 0.17]),
    bounce(-6, 3, [0.08, 0.22, 0.46]),
  ]);
  indirect.light.visible = quality !== 'potato';
  scene.add(indirect.light);
  const refresh = () => {
    s.sun.shadow.needsUpdate = true;
  };
  s.canvas.addEventListener('webglcontextrestored', refresh);
  s.defer(() => s.canvas.removeEventListener('webglcontextrestored', refresh));
  s.sun.shadow.autoUpdate = false;
  s.sun.shadow.needsUpdate = true;
  scene.environmentIntensity = 0.42;
  const cube = new T.BoxGeometry();
  let container: T.Object3D = scene;
  function block(pos: XYZ, size: XYZ, m: T.Material, parent: T.Object3D = container) {
    const mesh = new T.Mesh(cube, m);
    mesh.position.set(...pos);
    mesh.scale.set(...size);
    mesh.receiveShadow = mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const steel = material('metal', { color: 0x99acb8, roughness: 0.36, metalness: 0.65 });
  const slate = material('concrete', { color: 0x263344 });
  const enamel = material('resin', { color: 0xfb5e31, roughness: 0.28 });
  const warm = new T.MeshStandardMaterial({ emissive: 0xff9f4e, emissiveIntensity: 3.4 });
  const ice = new T.MeshStandardMaterial({ emissive: 0x50c6ff, emissiveIntensity: 2 });
  const glass = material('glass', {
    color: 0x62c2db,
    opacity: 0.32,
    roughness: 0.12,
    metalness: 0.34,
  });
  const asphalt = material('asphalt', { roughness: 0.24, metalness: 0.31, clearcoat: 0.4 });
  block([0, -0.25, 0], [28, 0.45, 240], asphalt);
  const detail = new T.Group();
  scene.add(detail);
  const trim: BoxSpec[] = [];
  for (let z = -100; z <= 100; z += 2) {
    for (const x of [-4.7, -3.3])
      trim.push({ position: [x, 0.025, z], size: [0.11, 0.07, 2], color: 0xb6b8bf });
    for (const x of [-1.9, 10])
      trim.push({ position: [x, 0.011, z], size: [0.14, 0.026, 1.68], color: 0xffb354 });
    trim.push({ position: [-4, 0.001, z], size: [2.6, 0.02, 0.28], color: 0x191c29 });
  }
  s.defer(s.boxes(detail, trim));
  const architecture = new T.Group();
  scene.add(architecture);
  container = architecture;
  const deck = block(
    [4, 0.09, 0],
    [10, 0.22, 29],
    material('stone', { color: 0x51637a, metalness: 0.25, roughness: 0.28 }),
  );
  const ribs = new T.Group();
  architecture.add(ribs);
  for (let z = -14; z <= 14; z += 3.5) {
    for (const side of [-1, 1]) {
      const x = 4 + side * 4.48;
      block([x, 2.4, z], [0.19, 4.6, 0.23], steel, ribs);
      block([x, 1.2, z], [0.23, 1.88, 0.25], slate, ribs);
      const y = block([x - side * 0.66, 4.27, z], [0.24, 2.05, 0.23], steel, ribs);
      y.rotation.z = side * 0.79;
      const beam = block([4 + side * 2.7, 5.04, z], [5.5, 0.18, 0.22], steel, ribs);
      beam.rotation.z = -side * 0.09;
    }
  }
  for (const x of [-0.9, 2, 6, 9]) {
    block([x, 4.81, 0], [0.09, 0.09, 29], warm);
    block([x, 4.93, 0], [0.24, 0.15, 29], slate);
  }
  block([4, 5.3, 0], [11, 0.07, 29], glass);
  block([8.52, 2.43, 0], [0.08, 4.5, 28], glass);
  block([4, 2.46, -14], [9, 4.5, 0.14], slate);
  for (let z = -11; z <= 10; z += 7) {
    if (view === 'gallery' && Math.abs(z) < 5) continue;
    block([6.7, 0.67, z], [1, 0.18, 4], material('wood'));
    block([7.15, 1.16, z], [0.16, 1, 4], material('wood'));
    for (const dz of [-1.65, 1.65]) block([6.7, 0.43, z + dz], [0.66, 0.47, 0.12], slate);
  }
  // Painted route sign, generated locally at display density.
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#132637';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.fillStyle = '#ffa969';
  ctx.fillRect(14, 14, 164, 164);
  ctx.fillStyle = '#122135';
  ctx.font = 'bold 118px Segoe UI';
  ctx.fillText('4', 61, 137);
  ctx.fillStyle = '#e2f7ff';
  ctx.font = 'bold 108px Segoe UI';
  ctx.fillText('Aster   /   N', 222, 134);
  ctx.fillText('↗', 870, 135);
  const signMap = new T.CanvasTexture(canvas);
  signMap.colorSpace = T.SRGBColorSpace;
  const sign = new T.MeshBasicMaterial({ map: signMap });
  for (const z of [-8, 5, 12]) {
    block([3.9, 3.8, z], [5.4, 1.06, 0.18], slate);
    block([3.9, 3.8, z + 0.1], [5.25, 0.96, 0.04], sign);
    for (const x of [2.4, 5.4]) block([x, 4.75, z], [0.04, 1, 0.04], steel);
  }
  const tram = new T.Group();
  architecture.add(tram);
  tram.position.set(-4, 0, 3);
  for (let i = 0; i < 3; i++) {
    const z = -i * 8.6;
    block([0, 1.58, z], [3, 2.58, 8.35], enamel, tram);
    block([0, 2.05, z], [3.04, 1.22, 8.38], slate, tram);
    block([0, 2.93, z], [2.98, 0.29, 8.25], steel, tram);
    block([0, 3.21, z], [1.76, 0.36, 5], slate, tram);
    block([0, 0.31, z], [2.45, 0.49, 7], slate, tram);
    for (const side of [-1, 1]) {
      for (let j = -3; j <= 3; j += 1.5) {
        block([side * 1.53, 2.07, z + j], [0.045, 0.93, 1.24], j === 0 ? warm : glass, tram);
        block([side * 0.87, 0.46, z + j], [0.34, 0.73, 0.75], slate, tram);
      }
      block([side * 1.53, 1.27, z], [0.03, 0.055, 8.25], warm, tram);
    }
  }
  block(
    [0, 2.04, 4.21],
    [2.75, 1, 0.095],
    material('glass', { opacity: 0.92, color: 0x315773 }),
    tram,
  );
  for (const side of [-1, 1]) block([side, 1.03, 4.2], [0.76, 0.19, 0.12], ice, tram);
  container = scene;
  if (['drive', 'arena', 'obby'].includes(view)) {
    architecture.visible = false;
    for (const x of [-11, 11]) block([x, 0.32, 0], [0.4, 0.64, 200], steel);
    if (view === 'arena') {
      for (const b of barriers) {
        block([b.x, 0.65, b.z], [3.2, 1.3, 1.32], enamel);
        block([b.x, 1.36, b.z], [3.2, 0.12, 1.32], warm);
      }
      for (const z of [-14.5, 14.5]) block([0, 0.4, z], [22, 0.8, 0.36], ice);
    }
    if (view === 'obby') {
      const disc = new T.CylinderGeometry(1.4, 1.4, 0.22, 32);
      for (let n = 0; n <= finish; n++) {
        const a = checkpoint(n);
        const pad = new T.Mesh(disc, n === finish ? warm : ice);
        pad.position.set(a.x, 0.1, a.z);
        scene.add(pad);
        if (n === finish) break;
        const b = bridge(n);
        block([b.x, 0.08, b.z], [1.88, 0.18, b.length], slate).rotation.y = b.angle;
        block([b.x, 0.18, b.z], [0.08, 0.015, b.length], warm).rotation.y = b.angle;
      }
    }
  }
  const mirror = new Reflector(new T.PlaneGeometry(9.8, 28), {
    color: 0x5b6876,
    clipBias: 0.003,
    textureWidth: 640,
    textureHeight: 360,
    multisample: 0,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(4, 0.208, 0);
  mirror.visible = view === 'reflection' && quality !== 'potato';
  scene.add(mirror);
  s.defer(() => {
    mirror.removeFromParent();
    mirror.geometry.dispose();
    mirror.dispose();
  });
  const lights: T.PointLight[] = [];
  for (let i = 0; i < (view === 'stress' ? 32 : 12); i++) {
    const light = new T.PointLight(i % 2 ? 0x66ccff : 0xff904d, i % 2 ? 38 : 68, 11, 2);
    light.position.set(i % 2 ? -1 : 4, 3.3, 11 - (i % 12) * 2);
    scene.add(light);
    lights.push(light);
  }
  const lamp = new T.SpotLight(0xffdec0, 110, 16, 0.68, 0.5, 2);
  lamp.position.set(1, 4.5, 6);
  lamp.target.position.set(3.1, 0.2, 3);
  scene.add(lamp, lamp.target);
  const captureAt = new T.Vector3(3.8, 2, 2);
  const receivers: T.MeshPhysicalMaterial[] = [];
  const excluded: T.Object3D[] = [mirror];
  const gallery = view === 'gallery';
  if (gallery) {
    const finishes = [
      'metal',
      'glass',
      'resin',
      'fabric',
      'wood',
      'concrete',
      'leather',
      'stone',
      'plastic',
      'water',
    ] as const;
    finishes.forEach((f, i) => {
      const x = 1 + (i % 5) * 1.44,
        z = i < 5 ? 2.3 : 0.47,
        y = i < 5 ? 1.12 : 2.61;
      block([x, (y - 0.55) / 2, z], [1.24, y - 0.55, 1.24], slate);
      const sphere = new T.Mesh(
        new T.SphereGeometry(0.55, 48, 28),
        material(
          f,
          f === 'glass' || f === 'water'
            ? {
                transmission: 0.86,
                opacity: 1,
                transparent: false,
                thickness: 0.8,
                ior: f === 'glass' ? 1.5 : 1.33,
              }
            : f === 'fabric'
              ? { sheen: 1, sheenColor: 0x95cdef }
              : {},
        ),
      );
      excluded.push(sphere);
      receivers.push(sphere.material);
      sphere.castShadow = true;
      sphere.position.set(x, y, z);
      scene.add(sphere);
    });
  }
  const probe =
    gallery && preset.lights >= 4
      ? new LocalReflection(s, receivers, quality === 'extreme' ? 256 : 128, profile)
      : undefined;
  const pool = s.own(
    new WorkerPool<number, BoxSpec[]>(
      () => new Worker(new URL('./blocks.worker.ts', import.meta.url), { type: 'module' }),
      2,
      24,
      profile,
    ),
  );
  const stream = s.own(
    new VisualStream(
      17,
      async (key, signal, priority) => {
        try {
          return await pool.run(Number(key), { signal, priority });
        } catch {
          signal.throwIfAborted();
          return buildings(Number(key));
        }
      },
      (_key, specs) => {
        const group = new T.Group();
        scene.add(group);
        const release = s.boxes(group, specs);
        s.sun.shadow.needsUpdate = true;
        return {
          dispose() {
            release();
            group.removeFromParent();
            s.sun.shadow.needsUpdate = true;
          },
        };
      },
      () => {},
      profile,
    ),
  );
  let cell = Infinity;
  const fx = new Particles(preset.particles),
    rng = random(321);
  s.points(fx, 0xffc882, 0.046);
  const update = (z: number, dt: number, detailLevel: number, particles: number, lit: number) => {
    sky.position.copy(s.camera.position);
    indirect.sample(s.camera.position);
    const index = Math.round(z / 10);
    if (cell !== index) {
      cell = index;
      const keys = [String(index)];
      for (let i = 1; i <= 8; i++) keys.push(String(index - i), String(index + i));
      stream.update(keys);
    }
    stream.commit(2, 2);
    if (!stream.pending) probe?.capture(captureAt, excluded);
    const pixels =
      (18 * s.canvas.height) / Math.max(1, s.camera.position.distanceTo(deck.position));
    detail.visible = highDetail(pixels * detailLevel, detail.visible, 90);
    for (let i = 0; i < lights.length; i++) lights[i]!.visible = i < lit;
    if (!frozen) fx.step(dt, -0.06, 0.16);
    const target = Math.floor(preset.particles * particles);
    for (let i = 0; i < Math.min(14, target - fx.count); i++)
      fx.emit(rng() * 13 - 5, rng() * 5 + 0.4, rng() * 27 - 14, 0.1, 0.24, 0, 1 + rng() * 4);
  };
  return { update, mirror, fx, stream, lights, indirect, probe };
}
