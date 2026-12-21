/** Composition root for the public game and development panel. */
import { ENGINE_VERSION } from '@shared';
import { ApiClient } from './api/api-client';
import { SyncService, type SyncOutcome } from './api/sync-service';
import { GameEngine } from './engine/game-engine';
import { progression } from './run';
import type { EnginePorts } from './engine/ports';
import { browserPhysics } from './adapters/ignite/browser-physics';
import { createGameRules } from './rules';
import { scoreShot } from './scoring';
import { createCpuPort } from './ai';
import solverUrl from './adapters/ignite/solver.worker.ts?worker&url';
import plannerUrl from './ai/worker.ts?worker&url';
import { attachAutosave, type AutosaveHandle } from './storage/autosave';
import { createBrowserStore, type KeyValueStore } from './storage/key-value-store';
import { SaveManager, type LoadResult } from './storage/save-manager';
import type { SaveData } from './storage/save-schema';

export const workerUrls = [solverUrl, plannerUrl];
export interface App {
  autosave: AutosaveHandle;
  engine: GameEngine;
  saves: SaveManager;
  api: ApiClient;
  sync: SyncService;
  store: KeyValueStore;
  /** What happened when loading the local save (show a notice if it was 'recovered'). */
  loadResult: LoadResult;
  /** Logs in, then syncs; restores the engine if a newer save came from the server. */
  login(username: string, password: string): Promise<SyncOutcome>;
  register(username: string, password: string, email?: string): Promise<SyncOutcome>;
  logout(): Promise<void>;
}

export async function createApp(
  ports: EnginePorts = createAppPorts(),
  deferRestore = false,
): Promise<App> {
  const store = createBrowserStore();
  const saves = new SaveManager({ store, engineVersion: ENGINE_VERSION });
  const engine = new GameEngine({ ports });
  const api = new ApiClient(
    import.meta.env.GAME_STANDALONE ? './api/v1' : import.meta.env.VITE_API_BASE_URL,
  );
  const sync = new SyncService(api, saves, store);

  // 1. Load the local save and continue the game if there was one.
  const loadResult = await saves.load();
  if (loadResult.status === 'recovered') {
    engine.bus.emit('save_recovered', {
      reason: loadResult.reason === 'too_new' ? 'unknown_version' : 'corrupt',
    });
  }
  if (!deferRestore) restoreGame(engine, saves.data);

  // 2. From now on, save automatically.
  const autosave = attachAutosave(engine, saves);

  const afterSync = (outcome: SyncOutcome): SyncOutcome => {
    if (
      outcome.action === 'downloaded' ||
      (outcome.action === 'conflict' && outcome.winner === 'remote')
    ) {
      // Never replace the game in the middle of a shot.
      if (!engine.twoPlayers && !engine.phase.match(/simulating|playback|evaluating/)) {
        if (!deferRestore || engine.phase !== 'menu') restoreGame(engine, outcome.data);
      }
    }
    return outcome;
  };

  // 3. If the browser already has a session with the server, sync in the background.
  if (!import.meta.env.GAME_STANDALONE)
    void api
      .ensureCsrf()
      .then(() => api.me())
      .then((user) => (user ? sync.start(user.username).then(afterSync) : null))
      .catch(() => {
        /* Offline or no backend: the game works fully locally (D-10). */
      });

  return {
    engine,
    autosave,
    saves,
    api,
    sync,
    store,
    loadResult,
    async login(username, password) {
      await api.ensureCsrf();
      const user = await api.login(username, password);
      return afterSync(await sync.start(user.username));
    },
    async register(username, password, email) {
      await api.ensureCsrf();
      const user = await api.register(username, password, email);
      return afterSync(await sync.start(user.username));
    },
    async logout() {
      await sync.syncNow().catch(() => undefined);
      sync.stop();
      await api.logout();
    },
  };
}

export function createAppPorts(): EnginePorts {
  return {
    physics: browserPhysics(),
    rules: createGameRules('loss'),
    run: progression,
    scoring: { score: scoreShot },
    cpu: createCpuPort({ observe: (m) => performance.mark('pocket:cpu', { detail: m }) }),
  };
}

function restoreGame(engine: GameEngine, data: SaveData | null): void {
  if (!data?.game) return;
  try {
    engine.restore(data.game);
  } catch (error) {
    console.warn('[app] saved game could not be restored, starting from the menu', error);
  }
}
