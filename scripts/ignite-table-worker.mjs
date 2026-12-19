import { parentPort, workerData } from 'node:worker_threads';
import { onlineDuel } from '../.ignite/table/online.js';
const duel = onlineDuel(workerData);
parentPort.postMessage(duel.state());
parentPort.on('message', async ({ seat, data }) => {
  const accepted = await duel.play(seat, data);
  parentPort.postMessage({ ...duel.state(), accepted });
});
