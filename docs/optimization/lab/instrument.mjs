import * as T from 'three';
import { Celebrations } from '../../../src/ignite/view/celebrations';
import { gamePhysics, gameWorld, loadTable } from '../../../src/adapters/ignite/game-physics';
import { config, quality } from '../../../src/ignite/config';
import { textileConfig as s, preset } from '../../../src/ignite/fiber-settings';
import { View } from '../../../src/ignite/view/render';
import { initialShot } from '../../../src/ignite/sim/cue';
import { playingArea, clothTiles } from '../../../src/ignite/view/coverage';
import { diagnose, formats, visual, physics, stress } from './probes.mjs';

let opt, v, w, r, gl, ext, cloud, original, flat;
const raf = () => new Promise((resolve) => requestAnimationFrame(resolve));
const now = () => performance.now();
const round = (x) => Math.round(x * 10000) / 10000;
export function dist(xs) {
  const a = xs.filter(Number.isFinite).sort((a, b) => a - b);
  return a.length
    ? [
        ...[0.5, 0.9, 0.95, 0.99, ...(a.length >= 10000 ? [0.999] : [])].map((p) =>
          round(a[Math.ceil(p * a.length) - 1]),
        ),
        a.length,
      ]
    : null;
}
const stressFamilies = ['coins', 'chips', 'confetti', 'sparks', 'smoke'];
const stressSteps = [1000, 5000, 10000, 25000, 50000, 100000];
const lists = {
  families: stressFamilies.flatMap((family) => stressSteps.map((count) => family + count)),
  gallery: ['coins1000', 'mixed', 'smoke256', 'confetti5000', 'chips1000', 'sparks5000'],
  celebration: [
    'coins1000',
    'confetti1000',
    'confetti5000',
    'confetti10000',
    'sparks5000',
    'chips1000',
    'smoke256',
    'mixed',
  ],
  core: [
    'game',
    'game-zones',
    'texture',
    'orbital',
    'macro-texture',
    'macro',
    'macro-noMicro',
    'macro-flat',
    'contact',
    'macro-balanced',
    'break',
    'moving',
    'spin',
    'follow',
    'slow',
    'switch',
    'vintage',
  ],
  scale: [
    'texture',
    'orbital',
    'macro',
    'dof',
    'blur',
    'msaa',
    'noShadow',
    'noContact',
    'high',
    'ultra',
  ],
  segment: ['s1', 's2', 's3', 's5', 'full002', 'chunk'],
  passes: ['texture', 'orbital', 'macro', 'dof', 'blur', 'moving', 'msaa', 'contact', 'vintage'],
  cpu: ['solve'],
  visual: ['visual'],
  test: ['formats', 'plan', 'lifecycle'],
  rows: ['bands', 'slice', 'native', 'whole', 'reverseSlice'],
  quick: ['formats', 'game', 'orbital', 'macro', 'break'],
  vfx: [
    ...[1000, 5000, 10000, 25000, 50000, 100000].flatMap((n) => ['points' + n, 'wide' + n]),
    'combined',
    'dust',
    'burst',
  ],
  isolate: [
    's1',
    's2',
    's3',
    's5',
    'macro-flat',
    'macro-noMicro',
    'points1000',
    'wide1000',
    'points5000',
    'wide5000',
    'points10000',
    'wide10000',
    'points25000',
    'wide25000',
    'points50000',
    'wide50000',
    'points100000',
    'wide100000',
    'combined',
  ],
  research: ['full'],
  history: ['full', 'full', 'full'],
  controlled: ['still', 'reuse', 'noRibbons', 'all16', 'macro-dof', 'macro-contact', 'run-break'],
  software: ['formats', 'game', 'game-zones'],
  long: ['break'],
  soak: ['soak'],
  endurance: ['endurance'],
  remount: ['remount'],
};
export function init(options) {
  opt = options;
  Object.assign(config, quality.Low, { profile: 'Low' });
  Object.assign(s, preset('Performance'));
  w = gameWorld();
  v = new View(w);
  r = v.renderer;
  w.onImpact = (e) => v.particles.hit(e);
  gl = r.getContext();
  ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  original = v.fibers.material;
  flat = original.clone();
  flat.uniforms = original.uniforms;
  flat.fragmentShader = 'void main(){gl_FragColor=vec4(0.5,0.5,0.5,1.);}';
  return {
    list: lists[opt.suite],
    renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'hidden',
    versionGL: gl.getParameter(gl.VERSION),
    dpr: devicePixelRatio,
    three: T.REVISION,
    extensions: gl.getSupportedExtensions(),
    timer: !!ext,
    limits: {
      texture: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      vertexTextures: gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS),
      samples: v.post.sampleCounts,
      points: Array.from(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)),
    },
    playingArea,
    clothTiles,
    css: [innerWidth, innerHeight],
  };
}
const shot = { ...initialShot, angle: 0, power: 0.8 };
const actual = { angle: 0, power: 0.8, spin: { x: 0, y: 0 } };
function setup(id) {
  const game = id.startsWith('game'),
    macro =
      id.startsWith('macro') || ['contact', 'follow', 'combined'].includes(id) || /^s\d/.test(id);
  const profile = game ? 'Low' : id === 'high' ? 'High' : id === 'ultra' ? 'Ultra' : 'Medium';
  Object.assign(config, quality[profile], {
    profile,
    guide: game,
    dof: id === 'dof',
    blur: id === 'blur' ? 1 : 0,
    contact: id !== 'noContact',
    rate: id === 'slow' ? 0.01 : 1,
  });
  if (id === 'msaa') config.aa = 4;
  r.shadowMap.enabled = id !== 'noShadow';
  const textile = game ? 'Performance' : id === 'macro-balanced' ? 'Balanced' : 'Realistic';
  Object.assign(s, preset(textile), { preset: textile, view: 0 });
  if (
    [
      'macro-texture',
      'texture',
      'noContact',
      'noShadow',
      'msaa',
      'dof',
      'blur',
      'high',
      'ultra',
    ].includes(id)
  )
    s.mode = 'Texture Only';
  if (id === 'game-zones') s.mode = 'Dynamic Ball Zones';
  if (id === 'macro-noMicro') s.shadows = false;
  if (/^s\d/.test(id)) s.segments = +id[1];
  if (id === 'full002' || id === 'chunk')
    Object.assign(s, {
      mode: 'Full Table Geometry',
      lod: false,
      density: id === 'chunk' ? 0.6 : 0.02,
    });
  w.reset();
  w.cloth.configure({ ...s }, 0);
  const run = ['all16', 'run-break'].includes(id);
  loadTable(
    w,
    gamePhysics.createRack('club', run ? 'run' : 'duel'),
    ['break', 'slow', 'follow', 'run-break'].includes(id) ? actual : undefined,
  );
  if (id === 'noRibbons') s.mode = 'Texture Only';
  if (id === 'macro-dof') config.dof = true;
  if (id === 'macro-contact') config.contact = false;
  if (id === 'all16')
    for (const b of w.balls) b.v.set(0.3 * Math.cos(b.id), 0, 0.3 * Math.sin(b.id));
  if (id === 'moving')
    for (const b of w.balls) b.v.set(0.3 * Math.cos(b.id), 0, 0.3 * Math.sin(b.id));
  if (id === 'spin' || id === 'blur') {
    w.balls[0].v.set(1, 0, 0.4);
    w.balls[0].w.y = 90;
  }
  v.particles.reset();
  if (['celebration', 'gallery', 'families'].includes(opt.suite)) {
    effects ??= new Celebrations();
    v.scene.add(effects);
    effects.reset();
    const counts =
      id === 'mixed'
        ? { coins: 512, confetti: 5000, sparks: 2000, chips: 512, smoke: 128, ring: 1 }
        : { [id.replace(/\d+$/, '')]: parseInt(id.match(/\d+/)[0]) };
    for (const [family, count] of Object.entries(counts)) {
      effects.emit(family, count, 42, 0, new T.Vector3(0, 0.06, 0));
      if (opt.suite === 'families') {
        // Analytical shader uses gl_InstanceID, with no per-instance buffer.
        // Override only the isolated test mesh, never production pool limits.
        if (!stressFamilies.includes(family) || !stressSteps.includes(count))
          throw Error('Invalid load');
        const live = effects.children.filter((o) => o.visible);
        if (live.length !== 1) throw Error('Expected one active family');
        live[0].geometry.instanceCount = count;
      }
    }
  }
  v.fibers.material = id === 'macro-flat' ? flat : original;
  for (const b of v.fibers.batches) b.material = v.fibers.material;
  const gear = id === 'vintage' ? 'vintage' : 'studio';
  if (v.gear.table !== gear) v.equip({ table: gear, cue: gear }, false);
  // Match historical benchmark physics explicitly after separating visual quality.
  [w.hz, w.iterations] = { Low: [480, 3], Medium: [600, 4], High: [720, 5], Ultra: [960, 7] }[
    profile
  ];
  config.hz = w.hz;
  config.iterations = w.iterations;
  v.apply();
  v.rig.home();
  if (macro) v.rig.macro(['contact', 'follow'].includes(id) ? 6 : 1, w);
  if (id === 'slow') w.advance(0.2);
  if (['still', 'reuse', 'noRibbons'].includes(id)) w.advance(0.1);
  if (cloud) {
    v.scene.remove(cloud);
    cloud.geometry.dispose();
    cloud.material.dispose();
    cloud = null;
  }
  if (/^(points|wide|combined)/.test(id)) {
    cloud = stress(id);
    v.scene.add(cloud);
  }
  if (['dust', 'burst'].includes(id))
    for (let i = 0; i < 30; i++) v.particles.puff(w.balls[i % 16].p, 1.6);
}
let effects;
function advance(id, i) {
  if (['still', 'reuse', 'noRibbons'].includes(id)) return;
  if (id === 'switch') {
    if (i % 2) v.rig.home();
    else v.rig.macro(6, w);
  }
  if (id === 'burst') for (let j = 0; j < 4; j++) v.particles.puff(w.balls[j].p, 1.6);
  w.advance(config.rate / 60);
  effects?.update(w.time);
  if (cloud) cloud.material.uniforms.t.value = w.time;
}
function draw() {
  v.frame(shot, 1 / 60);
}
// One sample per query, no nesting. Pass runs rotate the timed region.
function timer() {
  const pending = [];
  let active,
    invalid = 0;
  function begin(sample) {
    if (!ext || pending.length >= 32) {
      sample.valid = false;
      return;
    }
    const q = gl.createQuery();
    if (!q) {
      sample.valid = false;
      return;
    }
    active = { q, sample };
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
  }
  function end() {
    if (!active) return;
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    pending.push(active);
    active = null;
  }
  function poll(abandon = false) {
    if (!ext) return;
    let ready = 0;
    while (
      ready < pending.length &&
      gl.getQueryParameter(pending[ready].q, gl.QUERY_RESULT_AVAILABLE)
    )
      ready++;
    const bad = gl.getParameter(ext.GPU_DISJOINT_EXT);
    if (bad || abandon) {
      invalid += pending.length;
      ready = pending.length;
    }
    for (const { q, sample } of pending.splice(0, ready)) {
      if (bad || abandon) sample.valid = false;
      else {
        sample.gpu += gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        sample.count++;
      }
      gl.deleteQuery(q);
    }
  }
  return {
    begin,
    end,
    poll,
    pending,
    get invalid() {
      return invalid;
    },
  };
}
async function series(id) {
  const q = timer(),
    samples = [],
    runs = [];
  const pass = ['passes', 'isolate'].includes(opt.suite);
  let row, part, previous;
  function timed(obj, key, kind, filter = () => true) {
    const orig = obj[key];
    obj[key] = function (...args) {
      if (part !== kind || !filter(...args)) return orig.apply(this, args);
      q.begin(row);
      try {
        return orig.apply(this, args);
      } finally {
        q.end();
      }
    };
    return () => (obj[key] = orig);
  }
  const restore = pass
    ? [
        timed(r.shadowMap, 'render', 'shadow'),
        timed(r, 'render', 'post', (o) => o === v.post.quad),
        timed(r, 'renderBufferDirect', 'fx', (_c, _s, _g, _m, o) => o === cloud),
        timed(r, 'renderBufferDirect', 'fibers', (_c, _s, _g, m) => m === v.fibers.material),
        timed(
          r,
          'renderBufferDirect',
          'balls',
          (_c, _s, _g, m, o) => v.balls.includes(o) && m === o.material,
        ),
        timed(r, 'renderBufferDirect', 'bed', (_c, _s, _g, m) => m.uniforms?.rail?.value === -1),
      ]
    : [];
  const update = v.fibers.update;
  for (let rep = 0; rep < opt.reps; rep++) {
    v.fibers.update = update;
    setup(id);
    let at, first, wall;
    if (id === 'reuse') {
      draw();
      v.fibers.update = function () {
        Object.assign(this.stats, { planMs: 0, uploadMs: 0, drawn: 0, draws: 0 });
        this.cursor = 0;
        this.chunk();
      };
    }
    const start = samples.length;
    for (let i = -opt.warm; i < opt.frames; i++) {
      row = { gpu: 0, count: 0, valid: true, cpu: 0, sim: 0, chunks: 0 };
      part =
        i < 0
          ? 'warm'
          : opt.suite === 'isolate'
            ? cloud
              ? 'fx'
              : 'fibers'
            : pass
              ? ['shadow', 'post', 'fibers', 'bed', 'balls'][i % 5]
              : 'total';
      row.part = part;
      do {
        await raf();
        q.poll();
        if (!v.post.ready(v.fibers)) continue;
        if (!row.chunks) {
          const a = now();
          advance(id, i);
          row.sim = now() - a;
        }
        if (part === 'total') q.begin(row);
        const t = now();
        draw();
        row.cpu += now() - t;
        row.chunks++;
        if (part === 'total') q.end();
      } while (v.post.pending);
      wall = now();
      if (i === -opt.warm) first = wall;
      if (i === -1) at = wall;
      if (i >= 0) {
        const stat = v.fibers.stats;
        row.frame = wall - previous;
        row.plan = stat.planMs;
        row.pack = stat.uploadMs;
        row.drawn = stat.drawn;
        row.active = v.particles.drops.length;
        row.steps = w.steps;
        if (stat.drawn !== stat.submitted || gl.isContextLost()) throw Error('Incomplete image');
        samples.push(row);
      }
      previous = wall;
    }
    runs.push({ warmSpan: round(at - first), duration: round(wall - at), start });
  }
  for (const f of restore.reverse()) f();
  for (let i = 0; i < 120 && q.pending.length; i++) {
    await raf();
    q.poll();
  }
  q.poll(true);
  for (const a of samples) if (!a.valid || !a.count) a.gpu = null;
  for (const run of runs) {
    const rows = samples.slice(run.start, run.start + opt.frames);
    run.medians = ['frame', 'cpu', 'plan', 'gpu'].map(
      (k) => dist(rows.map((a) => a[k]))?.[0] ?? null,
    );
  }
  const metrics = Object.fromEntries(
    ['frame', 'cpu', 'sim', 'plan', 'pack', 'gpu', 'drawn', 'chunks', 'active', 'steps'].map(
      (k) => [k, dist(samples.map((a) => a[k]))],
    ),
  );
  const passGPU = {};
  if (pass) {
    for (const k of new Set(samples.map((a) => a.part)))
      passGPU[k] = dist(samples.filter((a) => a.part === k).map((a) => a.gpu));
    delete metrics.gpu;
  }
  const { target } = v.post,
    st = v.fibers.stats;
  const result = {
    id,
    framebuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    heap: performance.memory?.usedJSHeapSize ?? null,
    effects: effects?.counts(),
    profile: config.profile,
    mode: s.mode,
    density: s.density,
    segments: s.segments,
    camera: [v.rig.mode, v.rig.radius, v.rig.camera.fov],
    target: [target.width, target.height, target.samples, target.texture.type],
    shadow: config.shadow,
    hz: w.hz,
    ...metrics,
    samples: opt.raw
      ? samples.map((row) => [row.frame, row.cpu, row.gpu, row.plan, row.drawn])
      : undefined,
    passGPU,
    invalidQueries: q.invalid,
    fps: round((samples.length * 1000) / runs.reduce((a, b) => a + b.duration, 0)),
    runs,
    stats: { ...st },
    ...diagnose(v, draw, advance.bind(null, id, 0)),
    error: gl.getError(),
  };
  v.fibers.update = update;
  if (result.error) throw Error('GL ' + result.error);
  return result;
}
// Diagnostic only. Restrict changes to the exact full-row uploads used by r187.
async function transfer(id) {
  const upload = v.upload;
  if (id !== 'bands') v.upload = undefined;
  const subs = gl.texSubImage2D,
    store = gl.pixelStorei,
    update = v.fibers.update;
  let y = 0,
    calls,
    bytes,
    time;
  const samples = [],
    checks = [],
    spans = [];
  gl.pixelStorei = function (key, value) {
    if (key === gl.UNPACK_SKIP_ROWS) y = value;
    return store.call(this, key, value);
  };
  gl.texSubImage2D = function (...args) {
    const src = args[8];
    if (src?.buffer !== w.cloth.data.buffer) return subs.apply(this, args);
    const start = now(),
      size = 4 * w.cloth.cols;
    if ((id === 'slice' || id === 'reverseSlice') && args[5] === 1) {
      if (y !== args[3] || args[2] !== 0 || args[4] !== w.cloth.cols)
        throw Error('Unexpected region');
      args[8] = src.subarray(y * size, (y + 1) * size);
      store.call(this, gl.UNPACK_SKIP_ROWS, 0);
      subs.apply(this, args);
      store.call(this, gl.UNPACK_SKIP_ROWS, y);
    } else subs.apply(this, args);
    calls++;
    bytes += args[4] * args[5] * 16;
    time += now() - start;
  };
  v.fibers.update = function (...args) {
    if (id === 'whole') v.g.nap.value.clearUpdateRanges();
    return update.apply(this, args);
  };
  for (let rep = 0; rep < opt.reps; rep++) {
    setup('break');
    let last, at;
    for (let i = -opt.warm; i < opt.frames; i++) {
      await raf();
      advance('break', i);
      time = 0;
      calls = 0;
      bytes = 0;
      const t = now();
      draw();
      const end = now();
      if (i === -1) at = end;
      if (i >= 0) samples.push({ interval: end - last, cpu: end - t, texMs: time, calls, bytes });
      last = end;
    }
    spans.push(last - at);
    const digest = async (a) =>
      Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', a)))
        .map((x) => x.toString(16).padStart(2, '0'))
        .join('');
    const canvas = r.domElement,
      c = document.createElement('canvas');
    c.width = canvas.width;
    c.height = canvas.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(canvas, 0, 0);
    const rgba = ctx.getImageData(0, 0, c.width, c.height).data;
    const rt = new T.WebGLRenderTarget(w.cloth.cols, w.cloth.rows, {
      type: T.FloatType,
      depthBuffer: false,
    });
    const mat = new T.ShaderMaterial({
      uniforms: { field: v.g.nap },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'uniform highp sampler2D field;void main(){gl_FragColor=texelFetch(field,ivec2(gl_FragCoord.xy),0);}',
    });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const read = new Float32Array(w.cloth.data.length);
    if (gl.getExtension('EXT_color_buffer_float')) {
      r.setRenderTarget(rt);
      r.render(quad, new T.Camera());
      r.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, read);
      r.setRenderTarget(null);
    }
    rt.dispose();
    mat.dispose();
    quad.geometry.dispose();
    checks.push({
      pixels: await digest(rgba),
      cpu: await digest(w.cloth.data),
      gpu: gl.getExtension('EXT_color_buffer_float') ? await digest(read) : null,
      error: gl.getError(),
    });
  }
  v.upload = upload;
  gl.texSubImage2D = subs;
  gl.pixelStorei = store;
  v.fibers.update = update;
  return {
    id,
    checks,
    spans,
    ...Object.fromEntries(
      Object.keys(samples[0]).map((k) => [k, dist(samples.map((row) => row[k]))]),
    ),
    first: samples.slice(0, opt.frames),
  };
}
async function soak() {
  const start = now(),
    cycles = [];
  setup('run-break');
  for (let i = 0; i < opt.warm; i++) {
    await raf();
    advance('run-break', i);
    draw();
  }
  const rack = gamePhysics.createRack('club', 'run');
  for (let n = 0; n < opt.reps; n++) {
    const at = now(),
      intervals = [];
    let prev = at;
    loadTable(w, rack, actual);
    w.hz = config.hz;
    w.iterations = config.iterations;
    v.particles.reset();
    for (let i = 0; i < opt.frames; i++) {
      await raf();
      if (i === 0) v.rig.home();
      if (i === 90) v.rig.macro(6, w);
      if (i === 155) v.rig.home();
      advance('run-break', i);
      draw();
      if (v.post.pending || gl.isContextLost()) throw Error('Incomplete soak image');
      const end = now();
      intervals.push(end - prev);
      prev = end;
    }
    cycles.push({
      ms: round(prev - at),
      frame: dist(intervals),
      max: round(Math.max(...intervals)),
      ...r.info.memory,
      programs: r.info.programs.length,
      active: w.cloth.active.size,
      trail: w.cloth.trail.size,
      drops: v.particles.drops.length,
      heap: performance.memory?.usedJSHeapSize ?? null,
      error: gl.getError(),
    });
  }
  return { id: 'soak', elapsed: now() - start, cycles };
}
export async function run(id) {
  if (id === 'remount') {
    const cycles = [];
    for (let i = 0; i < opt.reps; i++) {
      v.dispose();
      document.querySelector('canvas').replaceWith(document.createElement('canvas'));
      const canvas = document.querySelector('canvas');
      canvas.style.cssText = 'width:100vw;height:100vh;display:block';
      await raf();
      const world = gameWorld(),
        view = new View(world);
      v = view;
      world.rack();
      view.frame(shot, 1 / 60);
      const context = view.renderer.getContext();
      if (context.isContextLost() || context.getError()) throw Error('Mount failed');
      cycles.push({
        ...view.renderer.info.memory,
        programs: view.renderer.info.programs.length,
        heap: performance.memory?.usedJSHeapSize ?? null,
      });
      if (i % 10 === 9) {
        await window.saveCheckpoint(cycles);
        await raf();
      }
    }
    v.dispose();
    return { id, cycles };
  }
  if (id === 'endurance') {
    const cycles = [];
    const start = now();
    for (let n = 0; now() - start < opt.frames * 1000; n++) {
      setup(['run-break', 'follow', 'game', 'break'][n % 4]);
      const intervals = [];
      let prev = now();
      while (now() - start < Math.min((n + 1) * 15000, opt.frames * 1000)) {
        await raf();
        advance(id, intervals.length);
        draw();
        if (gl.isContextLost() || v.post.pending || gl.getError())
          throw Error('Endurance frame failed');
        const t = now();
        intervals.push(t - prev);
        prev = t;
        if (
          intervals.length >= 60 &&
          intervals.at(-1) > 500 &&
          intervals.slice(-60).every((ms) => ms > 500)
        )
          throw Error('Persistent stall');
      }
      const heap = performance.memory;
      if (heap && heap.usedJSHeapSize > 0.8 * heap.jsHeapSizeLimit) throw Error('Heap pressure');
      cycles.push({
        elapsed: now() - start,
        profile: config.profile,
        mode: v.rig.mode,
        interval: dist(intervals),
        ...r.info.memory,
        programs: r.info.programs.length,
        heap: heap?.usedJSHeapSize ?? null,
      });
      await window.saveCheckpoint(cycles);
    }
    return { id, cycles };
  }
  if (id === 'soak') return soak();
  if (id === 'full') {
    setup('orbital');
    Object.assign(config, quality.High, {
      scale: 1,
      aa: 4,
      hz: 1440,
      iterations: 5,
      profile: 'Custom',
    });
    v.apply();
    w.rack();
    v.rig.home();
    for (let i = 0; i < 4; i++) w.balls[i].v.set(0.2 * Math.cos(i), 0, 0.2 * Math.sin(i));
    for (let i = 0; i < 12; i++) {
      await raf();
      w.advance(1 / 60);
      draw();
    }
    const t = now();
    Object.assign(s, preset('Unrestricted'), { preset: 'Unrestricted' });
    w.cloth.configure({ ...s }, w.time);
    const setupMs = now() - t,
      q = timer(),
      a = { valid: true, count: 0, gpu: 0 },
      trace = [];
    let cpu = 0,
      chunks = 0,
      polls = 0;
    await raf();
    const start = now();
    do {
      if (chunks) {
        await raf();
        q.poll();
      }
      if (gl.isContextLost() || now() - start > 120000) throw Error('Aborted full frame');
      if (!v.post.ready(v.fibers)) {
        polls++;
        continue;
      }
      const begin = now();
      q.begin(a);
      draw();
      q.end();
      cpu += now() - begin;
      chunks++;
      if (chunks % 100 === 0) trace.push([chunks, round(now() - start), v.fibers.stats.drawn]);
    } while (v.post.pending);
    const submittedMs = now() - start;
    for (let i = 0; i < 120 && q.pending.length; i++) {
      await raf();
      q.poll();
    }
    q.poll(true);
    return {
      id,
      profile: config.profile,
      setupMs,
      submittedMs,
      drainMs: now() - start,
      cpu,
      chunks,
      polls,
      trace,
      gpuTotal: a.valid && a.count === chunks ? a.gpu : null,
      queries: a.count,
      invalid: q.invalid,
      stats: v.fibers.stats,
      info: { ...r.info.render },
      target: [v.post.target.width, v.post.target.height, v.post.target.samples],
      error: gl.getError(),
    };
  }
  if (opt.suite === 'rows') return transfer(id);
  if (id === 'solve') return physics(dist);
  if (id === 'formats') return formats();
  if (id === 'visual') return visual(v, setup, draw);
  if (id === 'plan') {
    setup('orbital');
    advance(id, 0);
    draw();
    const plans = [];
    for (const p of ['Performance', 'Balanced', 'Realistic', 'Extreme', 'Unrestricted']) {
      Object.assign(s, preset(p));
      v.fibers.update(w, v.rig.camera, v.rig.target, v.post.target.height);
      const { stats, descriptors, budget } = v.fibers;
      plans.push({
        p,
        ...stats,
        budget,
        chunks: Math.ceil(stats.submitted / budget),
        capacity: descriptors.image.data.byteLength,
        used: v.fibers.plan.sizes.reduce((a, b) => a + b) * 16,
      });
    }
    return { id, plans };
  }
  if (id === 'lifecycle') {
    const counts = [];
    for (let i = 0; i < 30; i++) {
      setup(['game', 'vintage', 'macro'][i % 3]);
      advance(id, 0);
      draw();
      await raf();
      counts.push([
        r.info.memory.geometries,
        r.info.memory.textures,
        r.info.programs.length,
        w.cloth.data.byteLength,
      ]);
    }
    return { id, counts, error: gl.getError() };
  }
  if (opt.suite === 'gallery') {
    setup(id);
    v.rig.radius = 3.2;
    v.rig.target.y = 0.16;
    for (let i = 0; i < 18; i++) advance(id, i);
    draw();
    if (v.post.pending || gl.isContextLost()) throw Error('Incomplete VFX capture');
    const result = {
      id,
      counts: effects.counts(),
      images: { [id]: r.domElement.toDataURL('image/webp', 0.9) },
      error: gl.getError(),
    };
    effects.dispose();
    effects.removeFromParent();
    effects = undefined;
    return result;
  }
  return series(id);
}
