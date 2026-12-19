import { controller } from '../.ignite/table/track.js';
import { Worker } from 'node:worker_threads';
import { randomUUID } from 'node:crypto';
import { host } from './ignite-host.mjs';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
let tables = 0;
function table(emit) {
  tables++;
  const worker = new Worker(new URL('./ignite-table-worker.mjs', import.meta.url), {
    workerData: randomUUID(),
    resourceLimits: { maxOldGenerationSizeMb: 128 },
  });
  let state = { type: 'loading' },
    busy = true,
    closed = false;
  const fail = () => {
    if (closed) return;
    state = { type: 'failed' };
    busy = true;
    emit(state);
    void worker.terminate();
  };
  let timer = setTimeout(fail, 10000);
  worker.on('error', fail);
  worker.on('message', (next) => {
    clearTimeout(timer);
    if (closed || state.type === 'failed') return;
    busy = false;
    state = next;
    emit(state);
  });
  return {
    state: () => state,
    action(seat, data) {
      if (busy || seat !== state.turn || state.over || data?.revision !== state.revision)
        return false;
      busy = true;
      timer = setTimeout(fail, 10000);
      worker.postMessage({ seat, data });
      return true;
    },
    dispose() {
      closed = true;
      tables--;
      clearTimeout(timer);
      void worker.terminate();
    },
  };
}
export function serve(port = 0) {
  return host({
    port,
    serve: true,
    room: (name) => {
      if (name.startsWith('table-'))
        return tables >= 4 ? undefined : { capacity: 2, create: table };
      return {
        capacity: 32,
        radius: 24,
        create: () => ({ control: controller(name.split('-')[0]) }),
      };
    },
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const server = await serve(4198);
  console.info('http://' + server.address + '/nexus.html');
  process.once('SIGINT', () => void server.close());
}
