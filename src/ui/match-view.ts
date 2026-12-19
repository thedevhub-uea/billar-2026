import type { App } from '../app';
import type { EngineSnapshot } from '../engine/game-engine';
import type { Vec2 } from '@shared';
import { mountIgnite } from '../adapters/ignite/game-view';
import { flatTable } from '../adapters/ignite/flat-table';
import { createGameRules } from '../rules';
import { byId, t, button, levelNames, levels, instructions, type Profile } from './preferences';

import { board, breakdown, foulText, roundSummary } from './scoreboard';
function mode(g: EngineSnapshot) {
  const rack = g.variant === 'eight' ? t('Bola 8', '8-ball') : t('Bola 9', '9-ball');
  if (g.run) return `Run · ${t('Ronda', 'Round')} ${g.run.round}/20 · ${rack}`;
  return `${g.style === 'chaos' ? 'Chaos' : t('Clásico', 'Classic')} · ${rack} · CPU ${levelNames()[levels.indexOf(g.cpuLevel)]}`;
}
const player = () => t('Tú', 'You');
const who = (s: string) => (s === 'cpu' ? 'CPU' : player());
function result(g: EngineSnapshot) {
  const last = g.last;
  if (!last) return '';
  return `${who(last.shooter)} · ${last.foul ? t('Falta', 'Foul') + ' · ' + foulText(last.foul) : last.pots.length ? t('Embocadas', 'Potted') + ' ' + last.pots.join(', ') : t('Sin embocar', 'No pots')}`;
}
function target(g: EngineSnapshot) {
  if (g.run || (g.style === 'chaos' && g.variant === 'eight')) return '';
  const ids = createGameRules().getLegalTargets({
    ...g,
    shooter: g.turn,
    state: g.rulesState,
    table: g.physics,
  });
  const group = (s: 'cpu' | 'player') =>
    g.rulesState.groups[s] === 'solids' ? t('Lisas', 'Solids') : t('Rayadas', 'Stripes');
  const groups =
    g.variant === 'nine'
      ? ''
      : g.rulesState.groups.player
        ? `${player()} · ${group('player')} / CPU · ${group('cpu')}`
        : t('Mesa abierta', 'Open table');
  return [groups, ids.length === 1 ? t('Objetivo', 'Target') + ' ' + ids[0] : '']
    .filter(Boolean)
    .join(' · ');
}

export function mountMatch(app: App, profile: Profile, home: () => void) {
  const { engine, autosave } = app;
  const area = document.createElement('section');
  area.className = 'match';
  byId('pocket').append(area);
  const cameras = [
    t('Orbital', 'Orbit'),
    t('Taco', 'Cue'),
    t('Cine', 'Cinema'),
    'Macro',
    t('Libre', 'Free'),
    t('Cenital', 'Overhead'),
  ];
  area.innerHTML = `<canvas id="surface" tabindex="0" aria-label="${t('Mesa de billar', 'Pool table')}"></canvas>
 <svg id="zone" aria-hidden="true"><polygon fill="#f3c98233" stroke="#f3c982" stroke-dasharray="6 4"/></svg>
 <header class="bar top"><div id="status" role="status"></div>
 <select id="camera" aria-label="${t('Cámara', 'Camera')}">${cameras.map((c, i) => `<option value="${i}">${c}</option>`).join('')}</select>
 <span id="details"></span>${button('pause', t('Pausa', 'Pause'))}</header>
 <footer class="bar bottom"><div id="actions"></div><span id="issue" role="alert"></span></footer>
 <dialog id="dialog" class="deck" aria-labelledby="heading"></dialog>`;
  let canvas = byId<HTMLCanvasElement>('surface');
  const camera = byId<HTMLSelectElement>('camera'),
    dialog = byId<HTMLDialogElement>('dialog'),
    actions = byId('actions');
  let view: ReturnType<typeof mountIgnite> | undefined,
    flat: ReturnType<typeof flatTable> | undefined;
  let active = false,
    paused: EngineSnapshot | null = null,
    angle = 0,
    power = 85,
    lastPhase = '',
    lastError: string | null = null;
  let now = performance.now(),
    frameId = 0,
    muted = false;
  const issue = (s: string) => {
    byId('issue').textContent = s;
  };
  const fallback = () => {
    const previous = view;
    view = undefined;
    previous?.dispose();
    const copy = canvas.cloneNode() as HTMLCanvasElement;
    canvas.replaceWith(copy);
    canvas = copy;
    flat = flatTable(canvas, engine);
    camera.hidden = true;
    issue(t('Vista 2D por compatibilidad', 'Compatibility 2D view'));
  };
  try {
    if (!canvas.getContext('webgl2')) fallback();
    else {
      view = mountIgnite(
        canvas,
        engine,
        document.createElement('input'),
        (_, complete) => {
          if (complete && !canvas.dataset.ready) {
            canvas.dataset.ready = 'true';
            performance.mark('pocket:frame');
          }
        },
        profile,
      );
      camera.value = '5';
      view.camera(5);
      canvas.addEventListener(
        'webglcontextlost',
        () => {
          if (view && !view.disposed) fallback();
        },
        { once: true },
      );
    }
  } catch {
    fallback();
  }
  engine.bus.on('save_failed', () =>
    issue(
      t('Error al guardar. Comprueba el espacio disponible.', 'Save failed. Check free space.'),
    ),
  );
  camera.onchange = () => {
    view?.camera(Number(camera.value));
    canvas.focus();
  };
  function place(pos: Vec2) {
    try {
      engine.placeCueBall({ x: pos.x, z: pos.z });
      issue('');
      refresh();
    } catch {
      issue(
        t(
          'Posición no válida. Elige un espacio libre en la zona marcada.',
          'Invalid position. Pick a free spot inside the marked area.',
        ),
      );
    }
  }
  function shoot() {
    if (engine.phase !== 'aiming' || dialog.open || !Number.isFinite(angle)) return;
    engine.startCharging();
    engine.shoot({ angle: (angle * Math.PI) / 180, power: power / 100, spin: { x: 0, y: 0 } });
    refresh();
  }
  area.addEventListener('pointerdown', (e) => {
    if (e.target !== canvas || !e.isPrimary || e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const spot = (view ?? flat)!.point(
      (e.clientX - rect.left) / rect.width,
      (e.clientY - rect.top) / rect.height,
    );
    if (!spot) return;
    if (engine.phase === 'placing') place(spot);
    else if (engine.phase === 'aiming') {
      const cue = engine.table!.balls.find((b) => b.id === 0)!;
      angle = (Math.atan2(spot.z - cue.pos.z, spot.x - cue.pos.x) * 180) / Math.PI;
      byId<HTMLInputElement>('angle').value = angle.toFixed(3);
    }
  });
  let slowUntil = 0;
  engine.bus.on('ball_potted', ({ ball }) => {
    const pb = engine.currentPlayback;
    if (
      !ball ||
      !pb ||
      pb.tick >= pb.endTick ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const count = pb.result.events.filter((e) => e.type === 'ball_potted' && e.ball).length;
    if (count < 2 || slowUntil) return;
    engine.setTimeScale(count >= 4 ? 0.2 : count === 3 ? 0.3 : 0.5);
    slowUntil = performance.now() + 1200;
  });
  engine.bus.on('shot_ended', () => {
    slowUntil = 0;
  });
  const canPause = () => !['simulating', 'evaluating', 'playback'].includes(engine.phase);
  function modal(title: string, html: string) {
    dialog.innerHTML = `<h2 id="heading">${title}</h2>${html}`;
    if (!dialog.open) dialog.showModal();
  }
  function pause() {
    if (!canPause() || dialog.open) return;
    paused = engine.snapshot();
    engine.suspend();
    modal(
      t('Pausa', 'Pause'),
      `${paused ? breakdown(paused) : ''}<p>${instructions()}</p>${button('return', t('Seguir', 'Resume'), true)}${view ? button('sound', muted ? t('Activar sonido', 'Enable sound') : t('Silenciar', 'Mute')) : ''}${button('restart', t('Reiniciar', 'Restart'))}${button('save', t('Guardar y salir', 'Save and exit'))}${button('quit', t('Abandonar', 'Abandon'))}`,
    );
  }
  function resume() {
    if (!paused) return;
    const snapshot = paused;
    paused = null;
    dialog.close();
    engine.restore(snapshot);
    refresh();
  }
  dialog.oncancel = (event) => {
    event.preventDefault();
    resume();
  };
  function finish(g: EngineSnapshot) {
    const a = g.sides.player,
      b = g.sides.cpu;
    const final = g.run
      ? t('Fin de la run', 'Run over')
      : g.winner === 'player'
        ? t('¡Victoria!', 'Victory!')
        : g.winner === 'cpu'
          ? t('Derrota', 'Defeat')
          : t('Empate', 'Draw');
    const reason = g.run
      ? t('Sin tiros', 'Out of shots')
      : g.style === 'chaos'
        ? a.score + ' – ' + b.score
        : g.last?.shooter !== g.winner
          ? t('Bola decisiva ilegal', 'Illegal game ball')
          : t('Bola decisiva legal', 'Legal game ball');
    modal(
      final,
      `<strong>${mode(g)}</strong><p>${g.winner ? t('Ganador', 'Winner') + ' · ' + who(g.winner) + '<br>' : ''}${reason}<br>${result(g)}</p>
 <div>${t('Tiros', 'Shots')} · ${a.shots} / ${b.shots}<br>${t('Faltas', 'Fouls')} · ${a.fouls} / ${b.fouls}<br>${t('Embocadas', 'Potted')} · ${a.pots} / ${b.pots}</div>
 ${board(g)}${breakdown(g)}${button('again', g.run ? t('Nueva run', 'New run') : t('Revancha', 'Rematch'), true)}${button('exit', t('Volver al menú', 'Back to menu'))}`,
    );
  }
  function refresh() {
    if (paused || !active) return;
    const phase = (lastPhase = engine.phase);
    if (phase === 'placing' && view && camera.value !== '5') {
      camera.value = '5';
      view.camera(5);
    }
    lastError = engine.lastCpuDecisionError;
    const g = engine.snapshot();
    if (!g) return;
    const turn =
      phase === 'cpu_turn'
        ? lastError
          ? t('CPU interrumpida', 'CPU interrupted')
          : t('CPU pensando…', 'CPU thinking…')
        : phase === 'placing'
          ? t('Bola en mano', 'Ball in hand')
          : phase === 'aiming'
            ? t('Tu turno', 'Your turn')
            : phase === 'simulating'
              ? t('Calculando tiro…', 'Simulating shot…')
              : who(g.turn);
    byId('status').innerHTML =
      `<strong>${turn}</strong> · ${mode(g)}${board(g) ? '<br>' + board(g) : ''}<small>${[target(g), result(g)].filter(Boolean).join(' · ')}</small>`;
    byId('details').innerHTML =
      breakdown(g) && canPause() ? button('score', t('Puntos', 'Points')) : '';
    byId<HTMLButtonElement>('pause').disabled = !canPause();
    byId('zone').toggleAttribute('hidden', phase !== 'placing');
    const focused = actions.contains(document.activeElement);
    actions.innerHTML = '';
    if (phase === 'placing') {
      actions.innerHTML = `<strong>${g.isBreak ? t('Coloca la blanca en la zona de saque', 'Place inside the break zone') : t('Coloca la blanca en el paño', 'Place the cue ball on the cloth')}</strong>${button('place', t('Posición automática', 'Auto place'), true)}`;
    } else if (phase === 'aiming') {
      actions.innerHTML = `<label>${t('Ángulo', 'Angle')} ° <input id="angle" type="number" step="0.1" value="${angle.toFixed(3)}"></label>
 <label>${t('Potencia', 'Power')} <input id="power" type="range" min="3" max="100" value="${power}"><output id="percent">${power}%</output></label>
 ${button('shoot', t('Disparar', 'Shoot'), true)}`;
      byId('angle').oninput = () => {
        angle = Number(byId<HTMLInputElement>('angle').value);
      };
      byId('power').oninput = () => {
        power = Number(byId<HTMLInputElement>('power').value);
        byId('percent').textContent = power + '%';
      };
    } else if (phase === 'playback')
      actions.innerHTML = button('skip', t('Saltar tiro', 'Skip shot'));
    else if (phase === 'cpu_turn' && lastError)
      actions.innerHTML = button('retry', t('Reintentar CPU', 'Retry CPU'));
    else if (phase === 'game_over') finish(g);
    else if (g.run && ['round_end', 'reward', 'shop'].includes(phase))
      modal(t('Ronda superada', 'Round won') + ' · ' + g.run.round, roundSummary(g));
    if (focused) canvas.focus();
  }
  function open() {
    area.hidden = false;
    active = true;
    paused = null;
    dialog.close();
    if (engine.phase === 'round_intro') engine.beginRound();
    angle = 0;
    power = 85;
    refresh();
    canvas.focus();
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(loop);
  }
  async function exit(clear: boolean) {
    await autosave.flush();
    if (clear) {
      if (paused) await app.saves.clearGame();
      else engine.backToMenu();
    } else engine.suspend();
    active = false;
    paused = null;
    area.hidden = true;
    dialog.close();
    cancelAnimationFrame(frameId);
    await autosave.flush();
    home();
  }
  area.onclick = async (e) => {
    const id = (e.target as HTMLElement).id;
    if (id === 'place') {
      for (let i = 0; i < 32; i++) {
        const pos = { x: -0.635, z: i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.037 };
        if (
          engine.table!.balls.every(
            (b) => !b.id || b.potted || Math.hypot(pos.x - b.pos.x, pos.z - b.pos.z) > 0.058,
          )
        ) {
          place(pos);
          break;
        }
      }
    }
    if (id === 'score') {
      pause();
      const detail = dialog.querySelector('details');
      if (detail) detail.open = true;
    }
    if (id === 'claim' || id === 'next') {
      if (engine.phase === 'round_end') engine.continueAfterRound();
      if (id === 'next') {
        if (engine.phase === 'reward') engine.finishReward();
        engine.leaveShop(true);
        open();
      } else refresh();
    }
    if (id === 'shoot') shoot();
    if (id === 'skip') {
      engine.skipPlayback();
      refresh();
    }
    if (id === 'retry') {
      engine.retryCpuTurn();
      refresh();
    }
    if (id === 'pause') pause();
    if (id === 'return') resume();
    if (id === 'sound') {
      muted = !muted;
      view?.mute(muted);
      byId('sound').textContent = muted
        ? t('Activar sonido', 'Enable sound')
        : t('Silenciar', 'Mute');
    }
    if (id === 'save') await exit(false);
    if (
      id === 'quit' &&
      confirm(t('¿Abandonar y borrar la partida?', 'Abandon and clear this game?'))
    )
      await exit(true);
    if (id === 'exit') await exit(true);
    if (id === 'again' || id === 'restart') {
      const g = paused ?? engine.snapshot()!;
      engine.suspend();
      if (g.run) engine.startRun();
      else engine.startDuel(g.cpuLevel, undefined, g.variant, g.style);
      open();
    }
  };
  window.addEventListener('keydown', (e) => {
    if (!active || dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') {
      pause();
      return;
    }
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLButtonElement
    )
      return;
    if (e.key.toLowerCase() === 'v' && view) {
      camera.value = camera.value === '5' ? '0' : '5';
      view.camera(Number(camera.value));
    }
    if (engine.phase !== 'aiming') return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) shoot();
      return;
    }
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    angle += (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0) * (e.shiftKey ? 1 : 0.1);
    power = Math.max(
      3,
      Math.min(100, power + (e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0)),
    );
    refresh();
  });
  function loop(time: number) {
    if (!active) return;
    const dt = Math.max(0, Math.min(0.25, (time - now) / 1000));
    now = time;
    if (!dialog.open) {
      if (slowUntil && time >= slowUntil) {
        engine.setTimeScale(1);
        slowUntil = 0;
      }
      engine.update(dt);
      if (lastPhase !== engine.phase || lastError !== engine.lastCpuDecisionError) refresh();
      if (view) {
        try {
          view(dt, (angle * Math.PI) / 180, power / 100);
        } catch (error) {
          console.warn('Switching to canvas after render failure', error);
          fallback();
        }
      } else {
        flat!(dt, (angle * Math.PI) / 180);
        canvas.dataset.ready = 'true';
      }
      if (engine.phase === 'placing') {
        const x = engine.isBreak ? -0.635 : 1.24;
        const proj = (view ?? flat)!.screen;
        byId('zone').firstElementChild!.setAttribute(
          'points',
          [proj(-1.24, -0.605), proj(x, -0.605), proj(x, 0.605), proj(-1.24, 0.605)].join(' '),
        );
      }
    }
    frameId = requestAnimationFrame(loop);
  }
  return { open, quality: (next: Profile) => view?.quality(next) };
}
