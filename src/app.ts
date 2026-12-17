/**
 * Composition root: builds every piece and wires them together.
 * When a group finishes its real implementation, swap the mock here (only here).
 */
import { ENGINE_VERSION } from '@shared';
import { ApiClient } from './api/api-client';
import { SyncService, type SyncOutcome } from './api/sync-service';
import { GameEngine } from './engine/game-engine';
import { createMockPorts } from './engine/mocks';
import type { EnginePorts } from './engine/ports';
import { browserPhysics } from './adapters/ignite/browser-physics';
import { createEightBallRules, createGameRules } from './rules';
import { scoreShot } from './scoring';
import { createCpuPort } from './ai';
import { attachAutosave } from './storage/autosave';
import { createBrowserStore, type KeyValueStore } from './storage/key-value-store';
import { SaveManager, type LoadResult } from './storage/save-manager';
import type { SaveData } from './storage/save-schema';

export interface App {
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

export async function createApp(ports: EnginePorts = createAppPorts()): Promise<App> {
  const store = createBrowserStore();
  const saves = new SaveManager({ store, engineVersion: ENGINE_VERSION });
  const engine = new GameEngine({ ports });
  const api = new ApiClient(import.meta.env.VITE_API_BASE_URL);
  const sync = new SyncService(api, saves, store);

  // 1. Load the local save and continue the game if there was one.
  const loadResult = await saves.load();
  if (loadResult.status === 'recovered') {
    engine.bus.emit('save_recovered', {
      reason: loadResult.reason === 'too_new' ? 'unknown_version' : 'corrupt',
    });
  }
  restoreGame(engine, saves.data);

  // 2. From now on, save automatically.
  attachAutosave(engine, saves);

  const afterSync = (outcome: SyncOutcome): SyncOutcome => {
    if (
      outcome.action === 'downloaded' ||
      (outcome.action === 'conflict' && outcome.winner === 'remote')
    ) {
      // Never replace the game in the middle of a shot.
      if (!engine.phase.match(/simulating|playback|evaluating/)) {
        if (engine.phase !== 'menu') engine.backToMenu();
        restoreGame(engine, outcome.data);
      }
    }
    return outcome;
  };

  // 3. If the browser already has a session with the server, sync in the background.
  void api
    .ensureCsrf()
    .then(() => api.me())
    .then((user) => (user ? sync.start(user.username).then(afterSync) : null))
    .catch(() => {
      /* Offline or no backend: the game works fully locally (D-10). */
    });

  return {
    engine,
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

function createAppPorts(): EnginePorts {
  const mocks = createMockPorts();
  const gameRules = createGameRules();
  const eightBallRules = createEightBallRules();
  const cpu = createCpuPort();
  const isEightBallRack = (balls: { id: number }[]) =>
    balls.filter((ball) => ball.id !== 0).length === 15;

  return {
    ...mocks,
    physics: browserPhysics(),
    rules: {
      evaluate(input) {
        // A1 has not supplied a table variant yet. Never apply 8-ball rules to today's 9-ball rack.
        if (input.mode === 'duel' && !isEightBallRack(input.before.balls))
          return mocks.rules.evaluate(input);
        return gameRules.evaluate(input);
      },
      getLegalTargets(input) {
        return isEightBallRack(input.table.balls)
          ? eightBallRules.getLegalTargets(input)
          : mocks.rules.getLegalTargets(input);
      },
    },
    scoring: { score: scoreShot },
    cpu: {
      chooseDecision(context) {
        // The Worker uses the same 8-ball Rules contract, so route only a 15-object-ball rack to it.
        return isEightBallRack(context.state.balls)
          ? cpu.chooseDecision(context)
          : mocks.cpu.chooseDecision(context);
      },
    },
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
