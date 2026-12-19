import { host } from './ignite-host.mjs';
import { WebSocket } from 'ws';
import { once } from 'node:events';
import { cpuUsage, memoryUsage, argv, version } from 'node:process';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
const [out = '.ignite/load.json', duration = '4', sizes = '2,4,8,16,32,64,128,256', rate = '30'] =
  argv.slice(2);
const runs = sizes.split(',').map(Number);
if (
  !Number.isInteger(+duration) ||
  +duration < 2 ||
  +duration > 3600 ||
  runs.some((n) => !Number.isInteger(n) || n < 1 || n > 256) ||
  runs.length > 8 ||
  runs.length * duration > 3600
)
  throw Error('Load bounds');
const report = {
  sha: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  node: version,
  seconds: +duration,
  hz: +rate,
  records: [],
};
for (const n of runs) {
  const h = await host({ hz: +rate, replicate: Math.min(+rate, 20) });
  const opening = [],
    clients = [],
    rtt = [];
  let errors = 0,
    frames = 0;
  try {
    for (let i = 0; i < n; i++) {
      const ws = new WebSocket('ws://' + h.address + '/sync', { origin: 'http://' + h.address });
      clients.push(ws);
      opening.push(once(ws, 'open'));
      ws.on('error', () => errors++);
      ws.on('message', (data) => {
        const m = JSON.parse(data);
        if (m.type === 'error') errors++;
        if (m.type === 'pong') rtt.push(Date.now() - m.time);
        if (m.type === 'snapshot' || m.type === 'delta') frames++;
      });
      ws.on('open', () =>
        ws.send(JSON.stringify({ v: 1, type: 'hello', room: 'arena-' + Math.floor(i / 32) })),
      );
      if (opening.length === 32 || i === n - 1) await Promise.all(opening.splice(0));
    }
    await wait(1000);
    if (h.authority.connections !== n) throw Error('handshake');
    const start = performance.now(),
      cpu = cpuUsage(),
      before = { ...h.stats },
      tick = h.authority.tick;
    const windows = [];
    frames = 0;
    rtt.length = 0;
    let seq = 0,
      prev = start;
    const timer = setInterval(
      () => {
        seq++;
        for (const [i, ws] of clients.entries())
          if (ws.readyState === 1) {
            ws.send(
              JSON.stringify({
                v: 1,
                type: 'move',
                seq,
                x: Math.sin(seq * 0.03 + i),
                z: Math.cos(seq * 0.03 + i),
              }),
            );
            if (seq % 20 === 1) ws.send(JSON.stringify({ v: 1, type: 'ping', time: Date.now() }));
          }
      },
      1000 / Math.min(+rate, 20),
    );
    try {
      while (performance.now() - start < duration * 1000) {
        await wait(Math.min(15000, Math.max(1, duration * 1000 - performance.now() + start)));
        const now = performance.now();
        const memory = memoryUsage();
        const row = {
          elapsed: now - start,
          window: now - prev,
          memory,
          stats: { ...h.stats },
          cpu: cpuUsage(cpu),
          ticks: h.authority.tick - tick,
          frames,
          errors,
          connections: h.authority.connections,
          profile: h.profile.report(),
          rtt: rtt.splice(0),
          tickMs: h.profile
            .samples('server.tick')
            .slice(-Math.max(1, h.authority.tick - tick - (windows.at(-1)?.ticks ?? 0))),
        };
        windows.push(row);
        prev = now;
        const result = { n, before, windows };
        writeFileSync(
          out,
          JSON.stringify({ ...report, records: [...report.records, result] }) + '\n',
        );
        if (memory.rss > 1024 ** 3 || errors || row.connections !== n) throw Error('Unstable load');
      }
    } finally {
      clearInterval(timer);
    }
    report.records.push({ n, before, windows });
    console.info(
      n,
      h.authority.tick - tick,
      h.profile.report().find((p) => p.name === 'server.tick')?.p95,
      errors,
    );
  } finally {
    for (const ws of clients) ws.terminate();
    await h.close();
  }
}
