import { parentPort } from 'node:worker_threads';
import { resolveAction } from '../.ignite/table/duel.js';
parentPort.on('message', ({ game, seat, data }) => {
  try {
    parentPort.postMessage(resolveAction(game, seat, data));
  } catch {
    parentPort.postMessage(null);
  }
});
