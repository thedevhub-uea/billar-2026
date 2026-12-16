import { Actions, AudioMixer, Particles } from '@ignite/sdk';
import { Stage, Three as T, adaptive, Resolution, type Quality } from '@ignite/sdk/graphics';
import type { followBody, PhysicsWorld, Body, BodySpec, XYZ } from '@ignite/sdk/physics';

export const params = new URLSearchParams(location.search);
export const en = params.get('lang') === 'en';
export const tr = (es: string, english: string) => (en ? english : es);
export const el = <E extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as E;

export class Lab {
  readonly keys: Actions;
  readonly spark = new Particles(650);
  music?: AudioMixer;
  x = 0;
  z = 0;
  time = 0;
  private bindings = new Set<ReturnType<typeof followBody>>();
  constructor(
    readonly stage: Stage,
    readonly physics?: { world: PhysicsWorld; follow: typeof followBody },
  ) {
    if (physics) stage.simulate(physics.world);
    this.keys = stage.own(
      new Actions({
        left: ['KeyA', 'ArrowLeft'],
        right: ['KeyD', 'ArrowRight'],
        forward: ['KeyW', 'ArrowUp'],
        back: ['KeyS', 'ArrowDown'],
        jump: ['Space'],
        action: ['KeyE'],
        reset: ['KeyR'],
        sprint: ['ShiftLeft'],
      }),
    );
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-key]'))
      this.keys.bind(button, button.dataset.key!);
    stage.points(this.spark, 0xffdb56);
    stage.on('input', () => {
      const [x, z] = this.keys.poll({ jump: 0, action: 2, sprint: 5, reset: 3 });
      this.x = Number(this.keys.held('right')) - Number(this.keys.held('left')) || x;
      this.z = Number(this.keys.held('back')) - Number(this.keys.held('forward')) || z;
    });
    stage.on('fixed', (dt) => {
      this.time += dt;
      this.spark.step(dt);
    });
    stage.on('physics', () => {
      for (const b of this.bindings) b.capture();
    });
    stage.on('animation', (_, alpha) => {
      for (const b of this.bindings) b.draw(alpha);
    });
    el('sound').onclick = async () => {
      const mixer = (this.music ??= stage.own(new AudioMixer()));
      await mixer.unlock();
      const enabled = el('sound').getAttribute('aria-pressed') !== 'true';
      el('sound').setAttribute('aria-pressed', String(enabled));
      mixer.master.gain.value = enabled ? 1 : 0;
      mixer.tone(532, 0.25);
      el('sound').blur();
    };
  }
  get world() {
    if (!this.physics) throw Error('Physics not enabled');
    return this.physics.world;
  }
  bind(body: Body, node: T.Object3D) {
    if (!this.physics) throw Error('Physics not enabled');
    const b = this.physics.follow(body, node);
    this.bindings.add(b);
    b.draw(1);
    return () => this.bindings.delete(b);
  }
  block(
    position: XYZ,
    size: XYZ,
    color: number,
    opts: Partial<Omit<BodySpec, 'shape' | 'position'>> = {},
  ) {
    const mesh = this.stage.box(position, size, color);
    if (opts.rotation) mesh.quaternion.copy(opts.rotation);
    const body = this.world.add({ ...opts, position, shape: { box: size } });
    if (opts.kind && opts.kind !== 'fixed') this.bind(body, mesh);
    return { body, mesh };
  }
  burst(p: T.Vector3) {
    for (let i = 0; i < 55; i++)
      this.spark.emit(p.x, p.y, p.z, Math.sin(i * 31) * 3, i % 8, Math.cos(i * 31) * 3, 0.8);
    this.music?.tone(660, 0.25);
  }
  hint(es: string, english: string) {
    el('hint').textContent = tr(es, english);
  }
  status(value: string) {
    if (el('result').textContent !== value) el('result').textContent = value;
  }
  chase(body: Body, distance = 7, height = 3, rotate = false) {
    const cam = this.stage.camera;
    const target = new T.Vector3().copy(body.translation()).add(new T.Vector3(0, 0.64, 0));
    const arm = new T.Vector3(0, height, distance);
    if (rotate)
      arm.applyAxisAngle(
        new T.Vector3(0, 1, 0),
        new T.Euler().setFromQuaternion(new T.Quaternion().copy(body.rotation()), 'YXZ').y,
      );
    const hit = this.world.ray(target, arm, arm.length(), body);
    if (hit) arm.setLength(Math.max(0.4, hit.timeOfImpact - 0.22));
    cam.position.copy(target).add(arm);
    cam.lookAt(target);
  }
}
export async function makeLab(quality: Quality, simulate: boolean) {
  const mod = simulate ? await import('@ignite/sdk/physics') : undefined;
  const physics = mod
    ? { world: await mod.PhysicsWorld.create(), follow: mod.followBody }
    : undefined;
  const stage = new Stage(el<HTMLCanvasElement>('view'), { quality });
  const lab = new Lab(stage, physics);
  const auto = params.has('adaptive') ? adaptive(stage, new Resolution()) : undefined;
  const debug = params.has('debug');
  el('debug').hidden = !simulate;
  if (debug && physics) {
    const geometry = new T.BufferGeometry();
    const lines = new T.LineSegments(
      geometry,
      new T.LineBasicMaterial({ vertexColors: true, depthTest: false }),
    );
    lines.frustumCulled = false;
    lines.renderOrder = 10;
    stage.scene.add(lines);
    stage.on('late', () => {
      const { vertices, colors } = physics.world.raw.debugRender();
      geometry.dispose();
      geometry.setAttribute('position', new T.BufferAttribute(vertices, 3));
      geometry.setAttribute('color', new T.BufferAttribute(colors, 4));
    });
  }
  let count = 0,
    last = performance.now();
  stage.on('maintenance', () => {
    count++;
    const now = performance.now();
    if (now - last > 500) {
      const info = stage.renderer.info;
      el('meter').textContent =
        Math.round((count * 1000) / (now - last)) +
        ' fps · ' +
        info.render.calls +
        tr(' llamadas · ', ' draws · ') +
        (physics?.world.raw.bodies.len() ?? 0) +
        ' ' +
        tr('cuerpos', 'bodies') +
        (auto ? ' · ' + Math.round(100 * auto.scale) + '%' : '');
      last = now;
      count = 0;
    }
  });
  return lab;
}
