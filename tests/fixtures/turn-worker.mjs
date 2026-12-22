import { parentPort } from 'node:worker_threads';

// Exercise the actual pool's failure path without changing the Pocket Chaos worker.
parentPort.on('message', ({ game, data }) => {
  if (data === 'fail') throw Error('Test worker failure');
  if (data === 'wait') return;
  parentPort.postMessage({ game });
});
