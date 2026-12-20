import { parentPort, workerData } from 'node:worker_threads';
import { Checkpoint } from '../.ignite/sdk/authority.js';
import { statSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { onlineDuel, validateDuel } from '../.ignite/table/online.js';
// Opt-in local recovery of the single demo table. No identity data is stored.
const file = '.ignite/table-aster.json';
const checkpoint = workerData.persist
  ? new Checkpoint(
      {
        read() {
          const stats = statSync(file, { throwIfNoEntry: false });
          if (!stats) return;
          if (!stats.isFile() || stats.size > 262144) throw Error('Checkpoint limit');
          return readFileSync(file, 'utf8');
        },
        replace(text) {
          const temp = file + '.' + workerData.seed + '.tmp';
          writeFileSync(temp, text, { flag: 'wx', mode: 0o600 });
          renameSync(temp, file);
        },
      },
      1,
      validateDuel,
    )
  : undefined;
const saved = checkpoint?.read();
const duel = onlineDuel(workerData.seed, saved?.phase === 'game_over' ? undefined : saved);
parentPort.postMessage(duel.state());
parentPort.on('message', async ({ seat, data }) => {
  const accepted = await duel.play(seat, data);
  if (accepted) checkpoint?.write(duel.snapshot());
  parentPort.postMessage({ ...duel.state(), accepted, trail: duel.trail() });
});
