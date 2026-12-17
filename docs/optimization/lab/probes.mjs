import * as T from 'three';
import { gamePhysics, gameWorld, loadTable } from '../../../src/adapters/ignite/game-physics';
import { config, quality } from '../../../src/ignite/config';
import { textileConfig as s, preset } from '../../../src/ignite/fiber-settings';

export function diagnose(v, draw, step) {
  const r = v.renderer,
    gl = r.getContext(),
    undo = [],
    mats = new Set(),
    geos = new Set(),
    textures = new Map();
  const totals = {
    nodes: 0,
    meshes: 0,
    worldUpdates: 0,
    localUpdates: 0,
    uniforms: 0,
    programBinds: 0,
    materialRuns: 0,
    bufferCalls: 0,
    bufferBytes: 0,
    tex: [],
    texCallMs: 0,
  };
  let pass = 'scene',
    prev;
  const passes = {};
  function wrap(o, k, fn) {
    const orig = o[k];
    o[k] = function (...args) {
      return fn(() => orig.apply(this, args), ...args);
    };
    undo.push(() => (o[k] = orig));
  }
  v.scene.traverse((o) => {
    totals.nodes++;
    if (o.geometry) {
      geos.add(o.geometry);
      mats.add(o.material);
    }
    if (o.isMesh) totals.meshes++;
  });
  const ptr = T.Object3D.prototype;
  wrap(ptr, 'updateMatrix', (f) => {
    totals.localUpdates++;
    return f();
  });
  wrap(ptr, 'updateMatrixWorld', (f) => {
    totals.worldUpdates++;
    return f();
  });
  wrap(r.shadowMap, 'render', (f) => {
    pass = 'shadow';
    const x = f();
    pass = 'scene';
    return x;
  });
  wrap(r, 'renderBufferDirect', (f, c, sc, g, m, o) => {
    const kind =
      pass === 'shadow'
        ? pass
        : o === v.post.quad
          ? 'post'
          : v.balls.includes(o)
            ? 'balls'
            : o === v.particles
              ? 'dust'
              : m === v.fibers.material
                ? 'fibers'
                : m.uniforms?.rail?.value === -1
                  ? 'bed'
                  : 'other';
    if (m !== prev) totals.materialRuns++;
    prev = m;
    const p = (passes[kind] ??= { calls: 0, triangles: 0, points: 0 });
    const b = r.info.render,
      init = [b.calls, b.triangles, b.points];
    const x = f();
    p.calls += b.calls - init[0];
    p.triangles += b.triangles - init[1];
    p.points += b.points - init[2];
    return x;
  });
  for (const name of Object.getOwnPropertyNames(WebGL2RenderingContext.prototype)
    .concat(Object.getOwnPropertyNames(WebGLRenderingContext.prototype))
    .filter((k) => /^uniform(\d|Matrix)/.test(k))
    .filter((k, i, a) => a.indexOf(k) === i))
    wrap(gl, name, (f) => {
      totals.uniforms++;
      return f();
    });
  wrap(gl, 'useProgram', (f) => {
    totals.programBinds++;
    return f();
  });
  wrap(gl, 'bufferSubData', (f, target, off, data, src, len) => {
    totals.bufferCalls++;
    totals.bufferBytes += len ? len * data.BYTES_PER_ELEMENT : data.byteLength;
    return f();
  });
  wrap(gl, 'texSubImage2D', (f, ...a) => {
    const key = [a[4], a[5], a[6], a[7]].join('/');
    textures.set(key, (textures.get(key) ?? 0) + 1);
    const start = performance.now();
    const x = f();
    totals.texCallMs += performance.now() - start;
    return x;
  });
  step();
  draw();
  while (v.post.pending) draw();
  for (const f of undo) f();
  totals.tex = [...textures];
  return {
    passes,
    totals: { ...totals, materials: mats.size, geometries: geos.size },
    info: { ...r.info.render, ...r.info.memory, programs: r.info.programs.length },
    descriptors: [
      v.fibers.plan.sizes.reduce((a, b) => a + b) * 16,
      v.fibers.descriptors.image.data.byteLength,
    ],
    cloth: [v.world.cloth.data.byteLength, v.world.cloth.active.size, v.world.cloth.trail.size],
    particles: v.particles.drops.length,
  };
}
export function stress(id) {
  const n = Number(id.match(/\d+/)?.[0] ?? 25000),
    g = new T.BufferGeometry();
  const a = new Float32Array(3 * n);
  let seed = 23;
  for (let i = 0; i < a.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    a[i] = (seed >>> 0) / 4294967296;
  }
  g.setAttribute('position', new T.BufferAttribute(a, 3));
  const m = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    transparent: true,
    uniforms: { t: { value: 0 }, side: { value: id.startsWith('wide') ? 32 : 4 } },
    vertexShader: `uniform float t,side; varying float age;
    void main(){age=fract(t*.5+position.z);vec2 p=(position.xy-.5)*1.5;
    p.y+=age*(1.-age);p.x+=.1*sin(6.283*age);gl_Position=vec4(p,0.,1.);gl_PointSize=side;}`,
    fragmentShader: `varying float age;void main(){float v=1.-smoothstep(.15,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.52,.1,v*(1.-age));}`,
  });
  const cloud = new T.Points(g, m);
  cloud.frustumCulled = false;
  cloud.renderOrder = 10;
  return cloud;
}
export async function physics(dist) {
  const hash = async (data) =>
    Array.from(
      new Uint8Array(
        await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(data))),
      ),
    )
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('');
  const rack = gamePhysics.createRack('club', 'duel'),
    shot = { angle: 0, power: 0.8, spin: { x: 0, y: 0 } },
    cases = [];
  for (const mode of ['break', 'spin', 'single']) {
    const state = structuredClone(rack),
      params = structuredClone(shot);
    if (mode === 'spin') params.spin = { x: 0.5, y: -0.25 };
    if (mode === 'single') {
      state.balls = state.balls.slice(0, 1);
      params.power = 0.25;
    }
    const times = [],
      digests = new Set();
    let result;
    for (let i = -2; i < 12; i++) {
      Object.assign(config, quality[i % 2 ? 'Low' : 'Ultra'], { particles: i % 2 ? 0 : 150 });
      Object.assign(s, preset(i % 2 ? 'Performance' : 'Extreme'));
      const t = performance.now();
      result = gamePhysics.simulate(state, params);
      if (i >= 0) times.push(performance.now() - t);
      digests.add(await hash(result));
    }
    const playback = [];
    for (const fps of [30, 60, 144]) {
      const world = gameWorld();
      loadTable(world, state, params);
      const end = result.events.at(-1).tick;
      let tick = 0;
      const cpu = [];
      for (let j = 1; tick < end; j++) {
        const next = Math.min(end, Math.floor((j * 120) / fps));
        const start = performance.now();
        if (next > tick) world.advance((next - tick) / 120);
        cpu.push(performance.now() - start);
        tick = next;
      }
      const coordinates = state.balls.map((b) => world.balls[b.id].p.toArray());
      playback.push({
        fps,
        cpu: dist(cpu),
        hash: await hash(coordinates),
        maxXZ: Math.max(
          ...result.finalState.balls.map((b, i) =>
            Math.hypot(coordinates[i][0] - b.pos.x, coordinates[i][2] - b.pos.z),
          ),
        ),
      });
    }
    cases.push({
      mode,
      params,
      times,
      solve: dist(times),
      digests: [...digests],
      tick: result.events.at(-1).tick,
      events: result.events.length,
      playback,
    });
  }
  const perturb = [];
  for (const key of ['Low', 'Medium', 'High']) {
    for (const profile of ['Performance', 'Realistic']) {
      const world = gameWorld();
      loadTable(world, rack, shot);
      [world.hz, world.iterations] = { Low: [480, 3], Medium: [600, 4], High: [720, 5] }[key];
      world.cloth.configure(preset(profile), 0);
      for (let j = 0; j < 120; j++) world.advance(1 / 60);
      perturb.push({
        key,
        profile,
        white: world.balls[0].p.toArray(),
        hash: await hash(world.balls.map((b) => b.p.toArray())),
      });
    }
  }
  return { id: 'solve', cases, perturb };
}
export function formats() {
  const gl = document.createElement('canvas').getContext('webgl2');
  const ext = !!gl.getExtension('EXT_color_buffer_float'),
    lin = !!gl.getExtension('OES_texture_float_linear');
  const rows = [];
  const prog = gl.createProgram();
  function attach(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, '#version 300 es\n' + src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  attach(
    gl.VERTEX_SHADER,
    'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}',
  );
  attach(
    gl.FRAGMENT_SHADER,
    'precision highp float;uniform highp sampler2D tex;out vec4 c;void main(){c=texture(tex,vec2(.5));}',
  );
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.viewport(0, 0, 1, 1);
  for (const name of ['RGBA8', 'RGBA16F', 'RGBA32F']) {
    const byte = name === 'RGBA8',
      data = byte
        ? new Uint8Array([0, 0, 0, 255, 255, 255, 255, 255])
        : new Float32Array([0, 0, 0, 1, 1, 1, 1, 1]);
    const tex = gl.createTexture(),
      fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl[name],
      2,
      1,
      0,
      gl.RGBA,
      byte ? gl.UNSIGNED_BYTE : gl.FLOAT,
      data,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const renderable = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    let read = null;
    if (renderable) {
      gl.clearColor(0.25, 0.5, 0.75, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const a = byte ? new Uint8Array(4) : new Float32Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, byte ? gl.UNSIGNED_BYTE : gl.FLOAT, a);
      read = Array.from(a);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      2,
      1,
      gl.RGBA,
      byte ? gl.UNSIGNED_BYTE : gl.FLOAT,
      data,
    );
    const filter = [];
    for (const f of [gl.NEAREST, gl.LINEAR]) {
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, k, f);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const a = new Uint8Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, a);
      filter.push(a[0]);
    }
    rows.push({ name, renderable, read, filter, error: gl.getError() });
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(tex);
  }
  return { id: 'formats', ext, lin, rows };
}
// Diagnostic point per candidate. Keep the original vertex shader and early exits.
// Red means that the shader reached the end, green means the anchor is in clip space.
// No depth or fragment test of the actual ribbon is inferred from this result.
function survival(v) {
  const r = v.renderer,
    src = v.fibers,
    base = src.material;
  const n = src.stats.submitted;
  if (!n || src.pending) return null;
  const w = 2048,
    h = Math.ceil(n / w),
    target = new T.WebGLRenderTarget(w, h, { depthBuffer: false });
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3));
  const mat = new T.ShaderMaterial({
    uniforms: { ...base.uniforms, offsetN: { value: 0 }, rowsN: { value: h } },
    vertexShader:
      'uniform int offsetN,rowsN; flat varying float insideN;\n' +
      base.vertexShader.replace(
        /}\s*$/,
        `
    insideN=float(all(lessThanEqual(abs(gl_Position.xyz),vec3(gl_Position.w))));
    int slot=gl_InstanceID+offsetN;
    vec2 pixel=vec2(slot%2048,slot/2048)+.5;
    gl_Position=vec4(2.*pixel/vec2(2048,rowsN)-1.,0.,1.);gl_PointSize=1.;}`,
      ),
    fragmentShader: 'flat varying float insideN;void main(){gl_FragColor=vec4(1.,insideN,0.,1.);}',
    depthTest: false,
    depthWrite: false,
  });
  const points = new T.Points(geo, mat);
  points.frustumCulled = false;
  r.setRenderTarget(target);
  r.clear();
  r.autoClear = false;
  let offset = 0;
  src.batches.forEach((batch, e) => {
    if (!batch.visible) return;
    const u = mat.uniforms;
    geo.instanceCount = batch.geometry.instanceCount;
    u.offsetN.value = offset;
    u.block.value = 1 << e;
    u.skip.value = batch.userData.skip;
    u.first.value = batch.userData.first;
    mat.uniformsNeedUpdate = true;
    r.render(points, v.rig.camera);
    offset += geo.instanceCount;
  });
  const a = new Uint8Array(w * h * 4);
  r.readRenderTargetPixels(target, 0, 0, w, h, a);
  r.autoClear = true;
  r.setRenderTarget(null);
  target.dispose();
  mat.dispose();
  geo.dispose();
  let survived = 0,
    inside = 0;
  for (let i = 0; i < 4 * n; i += 4) {
    if (a[i]) survived++;
    if (a[i + 1]) inside++;
  }
  if (!survived || offset !== n || r.getContext().getError()) throw Error('Invalid diagnostic');
  return { n, survived, inside, rejected: n - survived };
}
function compare(a, b, out) {
  const { width: w, height: h } = a,
    A = a.data,
    B = b.data;
  const lum = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  let mae = 0,
    ssim = 0,
    tiles = 0,
    delta = 0,
    changed = 0,
    worst = 1;
  for (let y = 0; y < h; y += 8)
    for (let x = 0; x < w; x += 8) {
      let m = 0,
        n = 0,
        q = 0,
        t = 0,
        c = 0,
        k = 0;
      for (let j = y; j < Math.min(y + 8, h); j++)
        for (let l = x; l < Math.min(x + 8, w); l++) {
          const i = 4 * (j * w + l),
            u = lum(A, i),
            v = lum(B, i);
          const d = Math.abs(u - v);
          if (d > 2) changed++;
          if (out) {
            out.data[i] = d * 12;
            out.data[i + 1] = d * 4;
            out.data[i + 2] = d;
            out.data[i + 3] = 255;
          }
          m += u;
          n += v;
          q += u * u;
          t += v * v;
          c += u * v;
          k++;
          mae += d;
          delta += v - u;
        }
      m /= k;
      n /= k;
      const score =
        ((2 * m * n + 6.5025) * (2 * (c / k - m * n) + 58.5225)) /
        ((m * m + n * n + 6.5025) * (q / k - m * m + t / k - n * n + 58.5225));
      ssim += score;
      tiles++;
      worst = Math.min(worst, score);
    }
  return {
    ssim: ssim / tiles,
    worst,
    mae: mae / (w * h),
    signed: delta / (w * h),
    above2: changed,
  };
}
export function visual(v, setup, draw) {
  setup('orbital');
  const canvas = v.renderer.domElement,
    w = canvas.width,
    h = canvas.height;
  const ctx = (n, m = 1) => {
    const a = document.createElement('canvas');
    a.width = w * n;
    a.height = h * m;
    return a.getContext('2d', { willReadFrequently: true });
  };
  const images = {},
    rows = {},
    counts = {},
    temporal = [];
  const snap = () => {
    draw();
    if (v.post.pending) throw Error('Incomplete capture');
    const c = ctx(1);
    c.drawImage(canvas, 0, 0);
    return c.getImageData(0, 0, w, h);
  };
  const sheet = (key, frames) => {
    const c = ctx(frames.length);
    c.canvas.width = Math.round(w * 0.5) * frames.length;
    c.canvas.height = Math.round(h * 0.5);
    frames.forEach((f, i) => {
      if (key === 'orbital') {
        const source = ctx(1);
        source.putImageData(f, 0, 0);
        c.drawImage(source.canvas, (i * w) / 2, 0, w / 2, h / 2);
      } else c.putImageData(f, (i * w) / 2 - w / 4, -h / 4, w / 4, h / 4, w / 2, h / 2);
    });
    images[key] = c.canvas.toDataURL('image/webp', 0.9);
  };
  for (const id of ['orbital', 'macro', 'contact', 'vintage', 'game-zones']) {
    setup(id);
    v.world.advance(0.1);
    const ref = snap();
    counts[id] = survival(v);
    const repeat = snap();
    rows[id + 'Repeat'] = compare(ref, repeat);
    s.mode = 'Texture Only';
    const alt = snap(),
      diff = ctx(1).createImageData(w, h);
    rows[id] = compare(ref, alt, diff);
    if (['orbital', 'macro', 'contact'].includes(id)) sheet(id, [ref, alt, diff]);
  }
  setup('macro');
  v.world.advance(0.1);
  const a = snap();
  s.segments = 2;
  const b = snap();
  s.segments = 1;
  const c = snap();
  rows.two = compare(a, b);
  rows.one = compare(a, c);
  sheet('segments', [a, b, c]);
  setup('contact');
  v.world.advance(0.1);
  v.rig.follow = -1;
  v.rig.contactFollow = false;
  const white = v.world.balls[0];
  white.v.set(0.16, 0, 0);
  white.w.y = 25;
  const sequence = [];
  for (const dt of [0, 0.28, 2.5]) {
    v.world.advance(dt);
    sequence.push(snap());
    temporal.push({ time: v.world.time, ...v.world.cloth.state(-0.635, 0, v.world.time) });
  }
  sheet('wake', sequence);
  config.showTracks = false;
  rows.memory = compare(sequence[2], snap());
  config.showTracks = true;
  setup('macro');
  v.world.advance(0.1);
  let prev = snap();
  const pan = [];
  for (let i = 0; i < 12; i++) {
    v.rig.target.x += 0.000002;
    const next = snap();
    pan.push(compare(prev, next).mae);
    prev = next;
  }
  return { id: 'visual', rows, images, counts, temporal, pan };
}
