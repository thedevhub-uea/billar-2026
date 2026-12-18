// Real-time city streaming and post-close memory in one dedicated Chrome instance.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import process from 'node:process';
import { setTimeout as wait } from 'node:timers/promises';
import sirv from 'sirv';

const [dest = '.ignite/recovery', runs = '5', seconds = '30'] = process.argv.slice(2);
if (
  ![+runs, +seconds].every(Number.isInteger) ||
  +runs < 1 ||
  +runs > 10 ||
  +seconds < 10 ||
  +seconds > 90
)
  throw Error('Expected 1–10 runs of 10–90 seconds');

// Sum only processes reported by this test browser. Missing counters must stay null.
async function memory(session) {
  if (process.platform !== 'win32') return null;
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  const ids = processInfo.map((p) => p.id);
  if (!ids.length || !ids.every((id) => Number.isSafeInteger(id) && id > 0))
    throw Error('Invalid process ID');
  const command = `
    $ErrorActionPreference = 'Stop'
    $ids = @(${ids.join(',')})
    $processes = @(Get-Process -Id $ids -ErrorAction SilentlyContinue)
    $gpu = @(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -match '^pid_([0-9]+)_' -and $ids -contains [int]$Matches[1] })
    [pscustomobject]@{
      processes = $processes.Count
      privateBytes = ($processes | Measure-Object PrivateMemorySize64 -Sum).Sum
      dedicated = ($gpu | Measure-Object DedicatedUsage -Sum).Sum
      shared = ($gpu | Measure-Object SharedUsage -Sum).Sum
    } | ConvertTo-Json -Compress`;
  return JSON.parse(
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], {
      windowsHide: true,
      encoding: 'utf8',
      timeout: 15000,
    }),
  );
}

async function drive(duration) {
  const { stage, world } = window.lab;
  const { scene, renderer, camera } = stage;
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const start = await next(),
    z = camera.position.z,
    tick = stage.tick,
    dropped = stage.droppedSeconds;
  let prev = start,
    added = 0,
    removed = 0,
    lastSample = -Infinity;
  const events = [],
    resources = [],
    intervals = [];
  // The city adds each sector as a direct Group under the scene root.
  const add = ({ child }) => {
    if (child.isGroup) added++;
  };
  const remove = ({ child }) => {
    if (child.isGroup) removed++;
  };
  scene.addEventListener('childadded', add);
  scene.addEventListener('childremoved', remove);
  try {
    while (prev - start < duration) {
      const t = await next();
      if (gl.isContextLost() || !Number.isFinite(camera.position.z))
        throw Error('Invalid city state');
      intervals.push(t - prev);
      // The stage runs before this callback. Associate work with the following rAF interval.
      if (added || removed) events.push({ index: intervals.length, added, removed });
      added = removed = 0;
      if (t - lastSample >= 1000) {
        const materials = new Set(),
          geometries = new Set();
        let nodes = 0;
        scene.traverse((object) => {
          nodes++;
          if (object.geometry) geometries.add(object.geometry);
          if (object.material) for (const m of [object.material].flat()) materials.add(m);
        });
        resources.push({
          ms: t - start,
          nodes,
          materials: materials.size,
          geometries: geometries.size,
          bodies: world.raw.bodies.len(),
          textures: renderer.info.memory.textures,
          programs: renderer.info.programs.length,
        });
        lastSample = t;
      }
      prev = t;
    }
    // Include the interval after the last possible mutation.
    intervals.push((await next()) - prev);
    return {
      renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
      framebuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      distance: z - camera.position.z,
      ticks: stage.tick - tick,
      dropped: stage.droppedSeconds - dropped,
      events,
      resources,
      intervals: intervals.map((t) => Math.round(t * 1000) / 1000),
    };
  } finally {
    scene.removeEventListener('childadded', add);
    scene.removeEventListener('childremoved', remove);
  }
}

const server = createServer(sirv('.ignite/labs'));
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const session = await browser.newBrowserCDPSession();
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  await context.newPage(); // Keep a blank tab alive between measurements.
  const report = {
    schema: 1,
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    harness: createHash('sha256')
      .update(readFileSync(new URL(import.meta.url), 'utf8').replaceAll('\r\n', '\n'))
      .digest('hex'),
    browser: browser.version(),
    platform: process.platform,
    driver: process.env.AUDIT_DRIVER ?? null,
    seconds: +seconds,
    restMs: 5000,
    runs: [],
    errors: [],
  };
  mkdirSync(dest, { recursive: true });
  for (let i = 0; i < +runs; i++) {
    const page = await context.newPage();
    page.on('pageerror', (e) => report.errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') report.errors.push(m.text());
    });
    await page.goto(
      'http://127.0.0.1:' + server.address().port + '/labs.html?test&demo=city&quality=medium',
    );
    await page.waitForFunction(() => window.lab?.stage.tick >= 60);
    await page.keyboard.press('e');
    await page.keyboard.down('w');
    const run = await page.evaluate(drive, +seconds * 1000);
    await page.keyboard.up('w');
    await page.evaluate(() => window.lab.stage.stop());
    run.live = await memory(session);
    await page.evaluate(() => window.lab.stage.dispose());
    await page.close();
    await wait(report.restMs);
    run.rest = await memory(session);
    report.runs.push(run);
    writeFileSync(resolve(dest, 'recovery.json'), JSON.stringify(report) + '\n');
    console.info(i + 1, run.events.length, run.distance, run.live, run.rest);
    if (
      report.errors.length ||
      run.distance < 25 ||
      !run.events.some((e) => e.removed) ||
      run.resources.some((s) => s.bodies > 180) ||
      run.rest?.privateBytes > 4 * 1024 ** 3
    )
      throw Error('Invalid travel or process pressure');
  }
} finally {
  await browser?.close();
  server.close();
}
