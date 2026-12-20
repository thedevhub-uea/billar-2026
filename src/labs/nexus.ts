import { finish } from './course';
import './nexus.css';
import { Stage, Three as T } from '@ignite/sdk/graphics';
import {
  AdvancedRenderer,
  effects,
  presets,
  type Effect,
  type Preset,
} from '@ignite/sdk/rendering';
import { Profiler, QualityManager } from '@ignite/sdk/performance';
import type { Session } from '@ignite/sdk/network';
import { station } from './station';
import { duel } from './table';
const params = new URLSearchParams(location.search);
const tr = (a: string, b: string) =>
  (params.get('lang') ?? navigator.language).startsWith('es') ? a : b;
document.documentElement.lang = tr('es', 'en');
const get = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const choices = {
  station: 'Aster',
  gallery: tr('Materiales', 'Materials'),
  inside: tr('Interior', 'Interior'),
  night: tr('Calle nocturna', 'Night street'),
  reflection: tr('Reflejos', 'Reflections'),
  post: tr('Posprocesado', 'Post FX'),
  volume: tr('Atmósfera', 'Atmosphere'),
  stress: tr('Luces', 'Light stress'),
  arena: 'Arena',
  city: tr('Ciudad', 'City'),
  drive: tr('Conducción', 'Drive'),
  obby: 'Obby',
  table: 'Pocket Chaos',
  network: tr('Red', 'Network'),
};
function select<K extends string>(id: string, options: Record<K, string>, fallback: K) {
  const el = get<HTMLSelectElement>(id);
  const q = params.get(id);
  for (const key in options) el.add(new Option(options[key], key));
  el.value = q && Object.hasOwn(options, q) ? q : fallback;
  el.onchange = () => {
    params.set(id, el.value);
    location.search = params.toString();
  };
  return el.value as K;
}
const view = select<keyof typeof choices>('view', choices, 'station');
const quality = select<Preset>(
  'quality',
  Object.fromEntries(
    Object.keys(presets).map((n) => [n, n[0]!.toUpperCase() + n.slice(1)]),
  ) as Record<Preset, string>,
  'high',
);
const preset = presets[quality];
const frozen = params.has('still'),
  canvas = get<HTMLCanvasElement>('world');
const s = new Stage(canvas, {
  ratio: preset.ratio,
  shadow: preset.shadow,
  environment: quality !== 'potato' && quality !== 'low',
  exposure: 1.04,
});
const profile = new Profiler(300, {
  frame: 16.67,
  'cpu.fixed': 2,
  'cpu.render': 4,
  'stream.commit': 2,
});
profile.attach(s);
const city = station(s, quality, view, profile, frozen);
const active = new Set<Effect>(preset.effects);
if (view === 'volume') active.add('haze');
if (view === 'reflection') active.add('ssr');
if (view === 'post') active.add('focus');
let bypass = false,
  hdr = true,
  debugAO = false,
  automate = params.has('tour') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const pipeline = new AdvancedRenderer(s, { effects: [...active] }, profile);
const configure = () => pipeline.configure({ effects: bypass ? [] : [...active], hdr, debugAO });
const control = new QualityManager();
let adaptive = false,
  lights: number = preset.lights;
const panel = get('panel');
function toggle(name: string, initial: boolean, update: (value: boolean) => void, id: string) {
  const label = document.createElement('label'),
    input = document.createElement('input');
  input.type = 'checkbox';
  input.id = id;
  input.checked = initial;
  input.onchange = () => update(input.checked);
  label.append(input, name);
  panel.append(label);
}
toggle(
  tr('Calidad adaptativa', 'Adaptive quality'),
  false,
  (on) => {
    adaptive = on;
    if (!on) s.setScale(Math.min(preset.ratio, devicePixelRatio));
  },
  'auto',
);
toggle(
  tr('Luz indirecta', 'Indirect light'),
  city.indirect.light.visible,
  (on) => (city.indirect.light.visible = on),
  'indirect',
);
toggle(
  'HDR',
  hdr,
  (on) => {
    hdr = on;
    configure();
  },
  'hdr',
);
toggle(
  tr('Sombra solar', 'Sun shadow'),
  s.sun.castShadow,
  (on) => {
    s.renderer.shadowMap.enabled = on;
    s.sun.castShadow = on;
    if (!s.sun.shadow.mapSize.x) s.sun.shadow.mapSize.setScalar(512);
    s.sun.shadow.needsUpdate = true;
  },
  'shadow',
);
toggle(
  tr('Reflejo planar', 'Planar reflection'),
  city.mirror.visible,
  (on) => (city.mirror.visible = on),
  'mirror',
);
const labels: Record<Effect, string> = {
  ao: 'SSAO',
  ssr: 'SSR',
  bloom: 'Bloom',
  fxaa: 'FXAA',
  haze: tr('Bruma', 'Haze'),
  focus: tr('Desenfoque', 'Defocus'),
  sharpen: tr('Enfoque', 'Sharpen'),
  grain: tr('Grano', 'Grain'),
  vignette: tr('Viñeta', 'Vignette'),
  fringe: tr('Aberración', 'Fringing'),
  outline: tr('Contornos', 'Outline'),
};
for (const name of effects)
  toggle(
    labels[name],
    active.has(name),
    (on) => {
      if (on) active.add(name);
      else active.delete(name);
      configure();
    },
    name,
  );
toggle(
  tr('Ver solo AO', 'AO only'),
  false,
  (on) => {
    debugAO = on;
    if (on) {
      active.add('ao');
      get<HTMLInputElement>('ao').checked = true;
    }
    configure();
  },
  'debug',
);
const slider = (
  label: string,
  min: number,
  max: number,
  value: number,
  update: (n: number) => void,
) => {
  const l = document.createElement('label'),
    i = document.createElement('input'),
    out = document.createElement('span');
  i.type = 'range';
  i.min = String(min);
  i.max = String(max);
  i.value = String(value);
  out.textContent = i.value;
  i.oninput = () => {
    out.textContent = i.value;
    update(+i.value);
  };
  l.append(label, i, out);
  panel.append(l);
};
slider(tr('Luces', 'Lights'), 0, city.lights.length, lights, (n) => (lights = n));
slider(
  tr('Exposición', 'Exposure'),
  40,
  200,
  104,
  (n) => (s.renderer.toneMappingExposure = n / 100),
);
const tone = document.createElement('select');
tone.ariaLabel = tr('Curva', 'Tone mapping');
for (const [label, value] of [
  ['ACES', T.ACESFilmicToneMapping],
  ['AgX', T.AgXToneMapping],
  ['Reinhard', T.ReinhardToneMapping],
] as const)
  tone.add(new Option(label, String(value)));
tone.onchange = () => (s.renderer.toneMapping = Number(tone.value) as T.ToneMapping);
panel.append(tone);
for (const [id, target] of [
  ['inspect', 'stats'],
  ['options', 'panel'],
] as const)
  get(id).onclick = () => {
    const el = get(target);
    el.hidden = !el.hidden;
    get(id).setAttribute('aria-expanded', String(!el.hidden));
  };
get('compare').textContent = tr('Sin efectos', 'Bypass FX');
get('compare').onclick = () => {
  bypass = !bypass;
  get('compare').setAttribute('aria-pressed', String(bypass));
  configure();
};
get('name').textContent = choices[view];
get('tour').textContent = tr('Recorrido', 'Tour');
get('tour').onclick = () => {
  automate = !automate;
  get('tour').setAttribute('aria-pressed', String(automate));
};
const table = view === 'table' ? duel(tr) : undefined;
if (table) for (const id of ['compare', 'tour', 'options']) get(id).hidden = true;
get('hint').textContent = table
  ? tr(
      'Apunta sobre el paño. Coloca la blanca a la izquierda.',
      'Aim on the cloth. Place the cue ball on the left.',
    )
  : view === 'obby'
    ? tr('WASD · Sigue la línea hasta el último disco', 'WASD · Follow the line to the last disc')
    : tr('WASD para moverte · Arrastra para girar', 'WASD to move · Drag to orbit');
const avatars = new Map<number, T.Group>();
function actor(id: number, local: boolean) {
  if (!avatars.has(id)) {
    const group = new T.Group();
    scene.add(group);
    avatars.set(id, group);
    const c = local ? 0xff6538 : 0x42c7e4;
    if (view === 'drive') {
      s.box([0, 0.6, 0], [1.68, 0.7, 3.3], c, group);
      s.box([0, 1.08, -0.14], [1.48, 0.61, 1.96], 0x29354a, group);
      for (const x of [-0.78, 0.78])
        for (const z of [-1, 1]) s.box([x, 0.36, z], [0.26, 0.62, 0.65], 0x171c29, group);
    } else {
      s.box([0, 1, 0], [0.54, 0.72, 0.35], c, group);
      s.box([0, 1.56, 0], [0.38, 0.42, 0.4], 0xe9a477, group);
      s.box([0, 1.77, 0], [0.46, 0.16, 0.49], 0x202c44, group);
      for (const x of [-1, 1]) {
        s.box([x * 0.16, 0.33, 0], [0.23, 0.66, 0.29], 0x253450, group);
        s.box([x * 0.35, 1, 0], [0.14, 0.6, 0.23], c, group);
      }
    }
    group.traverse((o) => (o.castShadow = false));
  }
  return avatars.get(id)!;
}
const { scene, camera } = s;
const mobile = ['arena', 'city', 'drive', 'obby', 'network'].includes(view);
const room = view + '-' + (params.get('room')?.match(/^[a-z0-9]{1,14}$/)?.[0] ?? 'aster');
let net: Session | undefined,
  failed = '',
  connecting = false;
const connect = async () => {
  if (connecting || net) return;
  connecting = true;
  try {
    const { Session } = await import('@ignite/sdk/network');
    const { controller } = await import('./track');
    if (s.destroyed) return;
    const key = 'ignite-session-' + room;
    const session = (net = new Session('ws://' + location.host + '/sync', {
      room,
      control: controller(view),
      ticket: sessionStorage.getItem(key) ?? undefined,
      session: (_, token) => {
        sessionStorage.setItem(key, token);
        failed = '';
      },
      event: (data) => {
        failed = '';
        if ((data as { type?: string })?.type === 'failed')
          failed = tr('Reinicia la mesa', 'Restart the table');
        table?.event(data);
      },
      error: (code) => {
        table?.retry();
        failed = ['expired', 'ended'].includes(code)
          ? tr(
              'Sesión caducada. Desconecta y vuelve a entrar.',
              'Session expired. Disconnect and rejoin.',
            )
          : tr('Petición rechazada · ', 'Request denied · ') + code;
        if (['expired', 'ended'].includes(code)) sessionStorage.removeItem(key);
      },
    }));

    table?.bind(session);
    session.connect();
  } finally {
    connecting = false;
  }
};
get('online').onclick = () => {
  if (!net) void connect();
  else {
    net.dispose(true);
    table?.disconnect();
    sessionStorage.removeItem('ignite-session-' + room);
    net = undefined;
    failed = '';
  }
};
s.defer(() => net?.dispose());
if (table || mobile || params.has('online')) void connect();
let yaw = 0,
  heading = 0;
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) yaw -= e.movementX * 0.006;
};
const keys = new Set<string>();
const scope = new AbortController();
window.addEventListener(
  'keydown',
  (e) => {
    if (!e.altKey && !e.ctrlKey) keys.add(e.code);
  },
  { signal: scope.signal },
);
window.addEventListener('keyup', (e) => keys.delete(e.code), { signal: scope.signal });
window.addEventListener('blur', () => keys.clear(), { signal: scope.signal });
s.defer(() => scope.abort());
const origin = new T.Vector3(),
  target = new T.Vector3(),
  offset = new T.Vector3(),
  axis = new T.Vector3(0, 1, 0);
let t = 0,
  last = 0,
  frame = 0,
  frameMs = 0,
  cpu = 0,
  begin = 0;
s.on('input', () => {
  begin = performance.now();
  if (last) profile.record('frame', (frameMs = begin - last));
  last = begin;
});
s.on('fixed', (dt) => {
  if (!frozen) t += dt;
  const x = Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
    z = Number(keys.has('KeyS')) - Number(keys.has('KeyW'));
  if (net) {
    if (s.tick % 2 === 0 && !table) net.input(x, z);
  } else {
    origin.x = T.MathUtils.clamp(origin.x + x * dt * 5, -10, 10);
    origin.z = T.MathUtils.clamp(origin.z + z * dt * 5, -90, 90);
    actor(0, true).position.copy(origin).y = 0.2;
  }
});
s.on('late', (dt) => {
  if (net && net.prediction && !table) {
    const p = net.prediction;
    for (const id of p.entities.keys()) {
      const state = net.sample(id)!;
      const player = actor(id, id === p.id);
      player.position.set(state.x, 0.21, state.z);
      player.rotation.y = view === 'drive' ? -state.angle : state.angle;
      if (id === p.id) {
        origin.set(state.x, 0, state.z);
        if (view === 'drive') heading = -state.angle;
      }
    }
  }
  for (const [id, obj] of avatars)
    if (net ? !net.prediction?.entities.has(id) : id !== 0) {
      obj.removeFromParent();
      avatars.delete(id);
    }
  target.set(0, 2.25, 0).add(origin);
  offset.set(-7.3, 1.78, 14.4);
  if (view === 'inside') {
    target.set(4, 2.3, -4);
    offset.set(0.6, -0.52, 14);
  }
  if (view === 'gallery') {
    target.set(4, 1.92, 1);
    offset.set(0, 0.35, 7);
  }
  if (view === 'reflection' || view === 'post') {
    target.set(4, 1.35, 0);
    offset.set(-1.7, -0.43, 11);
  }
  if (view === 'night' || view === 'volume') {
    target.set(-5.4, 2, -4);
    offset.set(-4, 0.2, 16);
  }
  if (mobile) {
    target.copy(origin);
    target.y = 1;
    offset.set(0, view === 'obby' ? 7 : 3.3, 7.5);
  }
  if (automate) {
    target.z += Math.sin(t * 0.18) * 19;
    offset.y += 1.25 * Math.sin(t * 0.4);
  }
  if (camera.aspect < 1) offset.multiplyScalar(1.25);
  offset.applyAxisAngle(axis, heading + yaw + (automate ? Math.sin(t * 0.25) * 0.37 : 0));
  camera.position.copy(target).add(offset);
  camera.lookAt(target);
  const q = control.levels;
  city.update(
    camera.position.z,
    dt,
    adaptive ? q.detail : 1,
    adaptive ? q.particles : 1,
    lights * (adaptive ? q.lighting : 1),
  );
});
const report = get('report');
s.on('maintenance', () => {
  table?.tick();
  cpu = performance.now() - begin;
  profile.record('cpu.total', cpu);
  frame++;
  profile.record('draws', s.renderer.info.render.calls);
  profile.record('triangles', s.renderer.info.render.triangles);
  profile.record('stream.pending', city.stream.pending);
  profile.record('particles', city.fx.count);
  if (net) {
    profile.record('net.rtt', net.rtt);
    profile.record('net.jitter', net.jitter);
    profile.record('net.entities', net.prediction?.entities.size ?? 0);
    profile.record('net.corrections', net.prediction?.corrections ?? 0);
  }
  if (frame % 20) return;
  const { info } = s.renderer;
  const rows = profile.report(),
    interval = rows.find((p) => p.name === 'frame');
  const gpu = rows.filter((p) => p.name.startsWith('gpu.'));
  const online = net?.prediction;
  const status = net
    ? net.status +
      ' · ' +
      (online?.entities.size ?? 0) +
      ' · ' +
      net.rtt.toFixed(0) +
      ' ms' +
      (view === 'obby' && online
        ? ' · ' + (online.entities.get(online.id)?.score ?? 0) + ' / ' + finish
        : '')
    : '';
  get('online').textContent = net ? tr('Desconectar', 'Disconnect') : tr('Conectar', 'Connect');
  get('message').textContent =
    failed || pipeline.fallback || (table && net?.status === 'online' ? table.status() : status);
  const timings = rows
    .filter((p) => p.name.startsWith('pass.'))
    .map(
      (p) =>
        p.name.slice(5).padEnd(14) +
        p.p95.toFixed(2).padStart(6) +
        '  ' +
        (gpu.find((g) => g.name === 'gpu.' + p.name.slice(5))?.p95.toFixed(2) ?? '—').padStart(6),
    );
  report.textContent = [
    (1000 / (interval?.p50 || 1)).toFixed(0) + ' FPS · ' + canvas.width + ' × ' + canvas.height,
    'P95 ' + interval?.p95.toFixed(2) + ' ms · P99 ' + interval?.p99.toFixed(2) + ' ms',
    info.render.calls + ' draws · ' + info.render.triangles + ' △',
    city.fx.count + ' VFX · ' + city.stream.pending + ' pending',
    'RT ≈ ' + (pipeline.bytes / 1048576).toFixed(1) + ' MiB',
    ...(net
      ? [
          'RTT ' + net.rtt.toFixed(1) + ' ± ' + net.jitter.toFixed(1) + ' ms',
          '↓ ' + net.received + ' ↑ ' + net.sent + ' · Δ ' + (online?.corrections ?? 0),
        ]
      : []),
    'P95 ms           CPU     GPU',
    ...timings,
  ].join('\n');
});
s.on('maintenance', () => {
  if (!adaptive) return;
  const change = control.sample({
    frame: frameMs,
    gpu: pipeline.gpuMs,
    cpu,
    draws: s.renderer.info.render.calls,
    particles: city.fx.count,
    lights: Math.floor(lights * control.levels.lighting),
    streaming: city.stream.pending ? 3 : 0,
  });
  if (change === 'scale')
    s.setScale(control.levels.scale * Math.min(devicePixelRatio, preset.ratio));
});
for (const f of ['csv', 'json'] as const)
  get(f).onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([profile.export(f)]));
    a.download = 'nexus.' + f;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
if (params.has('test'))
  Object.assign(window, {
    nexus: {
      s,
      city,
      profile,
      pipeline,
      get session() {
        return net;
      },
    },
  });
window.addEventListener(
  'pagehide',
  (e) => {
    if (!e.persisted) s.dispose();
  },
  { once: true },
);
s.start();
