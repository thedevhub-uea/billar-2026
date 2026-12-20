// WebGL2 only. Serve the built SDK entry and no other project content.
import { chromium, firefox, webkit } from '@playwright/test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import process from 'node:process';
import { strict as assert } from 'node:assert';
const channel = process.argv[2] ?? 'chrome';
const moduleText = readFileSync('.ignite/sdk/gpu.js');
const server = createServer((req, res) => {
  if (req.headers.host !== '127.0.0.1:' + server.address().port) return res.writeHead(404).end();
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; object-src 'none'; frame-ancestors 'none'",
  );
  if (req.url === '/gpu.js')
    return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(moduleText);
  if (req.url === '/')
    return res
      .writeHead(200, { 'Content-Type': 'text/html' })
      .end('<!doctype html><canvas width=640 height=360></canvas>');
  res.writeHead(204).end();
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await ({ firefox, webkit }[channel] ?? chromium).launch(
    ['chrome', 'msedge'].includes(channel) ? { channel } : {},
  );
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:' + server.address().port);
  const result = await page.evaluate(async () => {
    const { OcclusionBudget, uploadColorAtlas } = await import('/gpu.js');
    const gl = document.querySelector('canvas').getContext('webgl2', { antialias: false });
    const program = gl.createProgram();
    function shader(type, text) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, '#version 300 es\n' + text);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program, sh);
      gl.deleteShader(sh);
    }
    shader(
      gl.VERTEX_SHADER,
      `uniform vec4 rect; uniform float z; out vec2 uv;
  void main(){uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  gl_Position=vec4(rect.xy+uv*rect.zw,z,1.);}`,
    );
    shader(
      gl.FRAGMENT_SHADER,
      `precision highp float; in vec2 uv; uniform sampler2D img; out vec4 color;
  void main(){color=texture(img,uv);}`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const rect = gl.getUniformLocation(program, 'rect'),
      z = gl.getUniformLocation(program, 'z');
    function draw(x, y, w, h, d) {
      gl.uniform4f(rect, x, y, w, h);
      gl.uniform1f(z, d);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    const clock = () => performance.now(),
      next = () => new Promise((r) => requestAnimationFrame(r));
    const size = 512,
      levels = [];
    const t = clock();
    for (let n = size; n >= 1; n >>= 1) {
      const rgba = new Uint8Array(n * n * 4),
        bc1 = new Uint8Array(8 * Math.ceil(n / 4) ** 2);
      for (let i = 0; i < rgba.length; i += 4) {
        rgba[i] = 255;
        rgba[i + 3] = 255;
      }
      for (let i = 0; i < bc1.length; i += 8) {
        bc1[i + 1] = 248;
        bc1[i + 2] = 224;
        bc1[i + 3] = 7;
      }
      levels.push({ rgba, bc1 });
    }
    const generated = clock() - t,
      atlases = [];
    let lease;
    const rgbaOnly = levels.map(({ rgba }) => ({ rgba }));
    const warm = uploadColorAtlas(gl, size, rgbaOnly);
    warm.dispose();
    for (const payload of [rgbaOnly, levels, rgbaOnly, levels]) {
      if (lease) {
        gl.bindTexture(gl.TEXTURE_2D, null);
        lease.dispose();
      }
      const begin = clock();
      lease = uploadColorAtlas(gl, size, payload, 4);
      const submit = clock() - begin;
      if (gl.getParameter(gl.TEXTURE_BINDING_2D) !== null) throw Error('Binding not restored');
      gl.bindTexture(gl.TEXTURE_2D, lease.texture);
      draw(-1, -1, 2, 2, 0);
      // Functional texture test only, outside the visibility timing loop.
      const pixel = new Uint8Array(4);
      gl.readPixels(320, 180, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      if (pixel[0] < 250 || pixel[1] > 2 || pixel[2] > 2) throw Error('Atlas sample ' + pixel);
      atlases.push({ format: lease.format, bytes: lease.bytes, submit, pixel: [...pixel] });
    }
    const probe = gl.createQuery();
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    draw(-1, -1, 2, 2, -0.4);
    gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, probe);
    draw(-0.5, -0.5, 1, 1, 0.5);
    gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
    for (let i = 0; i < 60 && !gl.getQueryParameter(probe, gl.QUERY_RESULT_AVAILABLE); i++)
      await next();
    const resultType = gl.getQueryParameter(probe, gl.QUERY_RESULT_AVAILABLE)
      ? gl.getQueryParameter(probe, gl.QUERY_RESULT)
      : null;
    gl.deleteQuery(probe);
    const culler = new OcclusionBudget(gl, 4, 16),
      scenarios = [];
    const candidates = Array.from({ length: 16 }, (_, id) => ({
      id,
      priority: 16 - id,
      drawBounds() {
        draw(-0.98 + (id % 4) * 0.5, -0.98 + Math.floor(id / 4) * 0.5, 0.46, 0.46, 0.3);
      },
    }));
    gl.enable(gl.DEPTH_TEST);
    let revision = 0;
    for (const [scene, cols] of [
      ['open', 0],
      ['interior', 3],
      ['district', 2],
      ['teleport', 0],
    ]) {
      for (const enabled of [false, true]) {
        revision++;
        const rows = [];
        for (let i = 0; i < 90; i++) {
          await next();
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          if (cols) draw(-1, -1, cols * 0.5, 2, -0.4);
          const start = clock();
          const hidden = enabled ? culler.test(revision, candidates) : new Set();
          const cpu = clock() - start;
          if (i === 0 && hidden.size) throw Error('Stale visibility');
          let draws = 0;
          for (const c of candidates) {
            if (hidden.has(c.id)) {
              if (c.id % 4 >= cols) throw Error('Visible bound hidden');
              continue;
            }
            for (let n = 0; n < 16; n++) {
              draw(
                -0.97 + (c.id % 4) * 0.5 + (n % 4) * 0.11,
                -0.97 + Math.floor(c.id / 4) * 0.5 + Math.floor(n / 4) * 0.11,
                0.1,
                0.1,
                0.5,
              );
              draws++;
            }
          }
          if (i >= 30) rows.push({ cpu, total: clock() - start, hidden: hidden.size, draws });
        }
        scenarios.push({ scene, enabled, rows });
      }
    }
    culler.dispose();
    lease.dispose();
    gl.deleteProgram(program);
    return {
      resultType,
      generated,
      atlases,
      scenarios,
      error: gl.getError(),
      extensions: gl.getSupportedExtensions(),
    };
  });
  writeFileSync(
    '.ignite/gpu-' + channel + '.json',
    JSON.stringify({
      sha: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
      channel,
      version: browser.version(),
      ...result,
    }) + '\n',
  );
  console.info(
    result.resultType,
    result.atlases,
    result.scenarios.map((s) => [s.scene, s.enabled, s.rows.at(-1)]),
  );
  assert.equal(result.error, 0);
  if (channel === 'chrome') {
    for (const [scene, expected] of [
      ['interior', 12],
      ['district', 8],
    ]) {
      const samples = result.scenarios.find((s) => s.scene === scene && s.enabled).rows;
      assert.ok(samples.some((s) => s.hidden === expected));
    }
  }
} finally {
  await browser?.close();
  server.close();
}
