import { mountIgnite } from '../adapters/ignite/game-view';
/**
 * TEMPORARY developer panel. It is not the game UI (that belongs to group 6, in src/ui).
 * It lets everyone drive the engine with the mocks, check the save/reload cycle and
 * try login + sync against the local Django server.
 * Texts here are developer-only, so they are not localized.
 */
import type { App } from '../app';

export function mountDebugPanel(root: HTMLElement, app: App): void {
  const { engine } = app;
  root.innerHTML = `
    <div class="debug">
      <canvas id="table" width="672" height="336" aria-label="Pocket Chaos"></canvas>
      <aside>
        <h1>Pocket Chaos <small>dev panel</small></h1>
        <p id="notice" role="status"></p>
        <dl id="state"></dl>
        <div id="actions"></div>
        <a href="./sandbox.html">IGNITE · Sandbox</a><br>
<label><input id="fibers" type="checkbox"> Dynamic fibers (F8 to reset)</label><br>
        <label>Angle ° <input id="angle" type="number" step="1" value="0"></label><br><label>Power <input id="power" type="range" min="0" max="1" step="0.01" value="0.8"></label>
        <label>Speed <input id="speed" type="range" min="0.1" max="1" step="0.05" value="1"></label>
        <details>
          <summary>Account &amp; sync</summary>
          <input id="user" placeholder="username" autocomplete="username">
          <input id="pass" type="password" placeholder="password" autocomplete="current-password">
          <button id="login">Log in</button> <button id="register">Register</button>
          <button id="logout">Log out</button>
        </details>
        <details>
          <summary>Save file</summary>
          <button id="export">Export JSON</button>
          <label class="file">Import JSON <input id="import" type="file" accept="application/json"></label>
          <button id="wipe">Delete local save</button>
        </details>
        <ol id="log"></ol>
      </aside>
    </div>`;

  const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const canvas = $<HTMLCanvasElement>('table');
  const draw3D = canvas.getContext('webgl2')
    ? mountIgnite(canvas, engine, $<HTMLInputElement>('fibers'))
    : null;
  if (!draw3D) $<HTMLInputElement>('fibers').disabled = true;
  const angle = () => (Number($<HTMLInputElement>('angle').value) * Math.PI) / 180;
  const notice = (text: string) => ($('notice').textContent = text);

  if (app.loadResult.status === 'ok' && app.loadResult.fromBackup) {
    notice('The last save was damaged; the previous one was loaded.');
  } else if (app.loadResult.status === 'recovered') {
    notice(`Save could not be read (${app.loadResult.reason}); starting fresh. A copy was kept.`);
  } else if (engine.phase !== 'menu') {
    notice('Game resumed from the local save.');
  }

  // ------------------------------------------------------------ event log
  const log = $('log');
  engine.bus.onAny((name, payload) => {
    if (name === 'run_updated') return;
    const li = document.createElement('li');
    li.textContent = `${String(name)} ${payload && Object.keys(payload).length ? JSON.stringify(payload) : ''}`;
    log.prepend(li);
    while (log.children.length > 40) log.lastElementChild?.remove();
  });
  engine.bus.on('save_failed', ({ reason }) => notice(`Save failed: ${reason}`));

  // ------------------------------------------------------------ actions per phase
  const power = () => Number($<HTMLInputElement>('power').value);
  const actionsByPhase: Record<string, [string, () => void][]> = {
    menu: [
      ['New run', () => engine.startRun()],
      ['Duel (easy CPU)', () => engine.startDuel('easy')],
    ],
    round_intro: [['Start round', () => engine.beginRound()]],
    placing: [['Place cue ball', () => engine.placeCueBall({ x: -0.56, z: 0 })]],
    aiming: [
      [
        'Shoot',
        () => {
          engine.startCharging();
          engine.shoot({ angle: angle(), power: power(), spin: { x: 0, y: 0 } });
        },
      ],
    ],
    playback: [['Skip', () => engine.skipPlayback()]],
    cpu_turn: [],
    round_end: [['Continue', () => engine.continueAfterRound()]],
    reward: [
      [
        'Pick card "double"',
        () => engine.updateRun((r) => ({ ...r, cards: [...r.cards, 'double'] })),
      ],
      ['Go to shop', () => engine.finishReward()],
    ],
    shop: [
      [
        'Buy amulet (3 coins)',
        () =>
          engine.updateRun((r) =>
            r.coins >= 3 ? { ...r, coins: r.coins - 3, amulets: [...r.amulets, 'lucky'] } : r,
          ),
      ],
      ['Next round', () => engine.leaveShop()],
    ],
    game_over: [],
  };

  const renderActions = () => {
    const box = $('actions');
    box.replaceChildren();
    const list = [...(actionsByPhase[engine.phase] ?? [])];
    if (engine.phase !== 'menu' && !engine.phase.match(/simulating|playback|evaluating/)) {
      list.push(['Back to menu', () => engine.backToMenu()]);
    }
    for (const [label, action] of list) {
      const button = document.createElement('button');
      button.textContent = label;
      button.onclick = () => {
        try {
          action();
        } catch (error) {
          notice((error as Error).message);
        }
      };
      box.append(button);
    }
  };

  const renderState = () => {
    const run = engine.run;
    const rows: [string, string][] = [
      ['Phase', engine.phase],
      ['Mode', engine.mode ?? '-'],
      ['Turn', engine.turn ?? '-'],
      ['Save revision', String(app.saves.revision)],
      ['Account', app.sync.user ?? 'not logged in'],
    ];
    if (run) {
      rows.push(
        ['Round', String(run.round)],
        ['Score', `${run.score} / ${run.target}`],
        ['Shots left', String(run.shotsLeft)],
        ['Coins', String(run.coins)],
        ['Amulets', run.amulets.join(', ') || '-'],
      );
    }
    if (engine.winner) rows.push(['Winner', engine.winner]);
    $('state').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  };

  engine.bus.on('phase_changed', () => {
    renderActions();
    renderState();
  });
  engine.bus.on('run_updated', renderState);
  engine.bus.on('game_loaded', () => {
    renderActions();
    renderState();
  });
  app.saves.onSaved(renderState);

  $<HTMLInputElement>('speed').oninput = (e) =>
    engine.setTimeScale(Number((e.target as HTMLInputElement).value));

  // ------------------------------------------------------------ account
  const credentials = () =>
    [$<HTMLInputElement>('user').value, $<HTMLInputElement>('pass').value] as const;
  const account = async (task: () => Promise<unknown>) => {
    try {
      const outcome = await task();
      notice(`OK ${outcome ? JSON.stringify((outcome as { action?: string }).action) : ''}`);
    } catch (error) {
      notice(`Account error: ${(error as Error).message}`);
    }
    renderState();
    renderActions();
  };
  $('login').onclick = () => account(() => app.login(...credentials()));
  $('register').onclick = () => account(() => app.register(...credentials()));
  $('logout').onclick = () => account(() => app.logout());

  // ------------------------------------------------------------ save file
  $('export').onclick = () => {
    const blob = new Blob([app.saves.exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pocket-chaos-save.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  $<HTMLInputElement>('import').onchange = async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const data = await app.saves.importJson(await file.text());
      if (engine.phase !== 'menu') engine.backToMenu();
      if (data.game) engine.restore(data.game);
      notice('Save imported.');
    } catch (error) {
      notice((error as Error).message);
    }
  };
  $('wipe').onclick = async () => {
    if (engine.phase !== 'menu') engine.backToMenu();
    await app.saves.wipe();
    notice('Local save deleted.');
    renderState();
  };

  // ------------------------------------------------------------ drawing + loop
  const colors = [
    '#f5f5f0',
    '#f2c230',
    '#2155c4',
    '#d63a2f',
    '#6a2fa0',
    '#f07a1a',
    '#1f8a4c',
    '#7a2a1a',
    '#111',
  ];
  const draw = (dt: number) => {
    if (draw3D) return draw3D(dt, angle(), power());
    const ctx = canvas.getContext('2d')!;

    const table = engine.table;
    ctx.fillStyle = '#0f5132';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!table) return;
    const scale = canvas.width / table.table.width;
    const toPx = (x: number, z: number) =>
      [(x + table.table.width / 2) * scale, (z + table.table.height / 2) * scale] as const;
    ctx.fillStyle = '#000';
    for (const p of table.table.pockets) {
      const [x, y] = toPx(p.center.x, p.center.z);
      ctx.beginPath();
      ctx.arc(x, y, p.radius * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const b of table.balls) {
      if (b.potted) continue;
      const [x, y] = toPx(b.pos.x, b.pos.z);
      ctx.fillStyle = colors[b.id % 8 === 0 && b.id ? 8 : b.id % 8] ?? '#fff';
      ctx.beginPath();
      ctx.arc(x, y, table.table.ballRadius * scale, 0, Math.PI * 2);
      ctx.fill();
      if (b.id) {
        ctx.fillStyle = b.id >= 9 ? '#000' : '#fff';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(b.id), x, y + 3);
      }
    }
  };

  let last = performance.now();
  const frame = (now: number) => {
    engine.update((now - last) / 1000);
    draw((now - last) / 1000);
    last = now;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  renderActions();
  renderState();
}
