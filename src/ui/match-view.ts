import type { MatchSession } from '../match-session';
import type { App } from '../app';
import type { EngineSnapshot } from '../engine/game-engine';
import type { Vec2 } from '@shared';
import { ask } from './ask';
import { mountIgnite } from '../adapters/ignite/game-view';
import { flatTable } from '../adapters/ignite/flat-table';
import { hud, stats, animateTotal } from './hud';
import { club } from '../audio/club';
import { presentation } from './presentation';
import { controls, bindControls, applySettings, settings, reduced } from './settings';
import { byId, t, button, levelNames, levels, instructions, type Profile } from './preferences';

import { board, breakdown, foulText, roundSummary } from './scoreboard';
function mode(g: EngineSnapshot) {
  const rack = g.variant === 'eight' ? t('Bola 8', '8-ball') : t('Bola 9', '9-ball');
  if (g.run) return `Run · ${t('Ronda', 'Round')} ${g.run.round}/20 · ${rack}`;
  return `${g.style === 'chaos' ? 'Chaos' : t('Clásico', 'Classic')} · ${rack}`;
}
export function mountMatch(
  app: App,
  profile: Profile,
  home: (setup?: boolean) => void,
  session: MatchSession,
) {
  const { engine, autosave } = app;
  let previousLock = false;
  const who = (s: 'cpu' | 'player') =>
    session.names?.[s].name ?? (s === 'cpu' ? 'CPU' : t('Tú', 'You'));
  function result(g: EngineSnapshot) {
    const last = g.last;
    if (!last) return '';
    return `${who(last.shooter)} · ${last.foul ? t('Falta', 'Foul') + ' · ' + foulText(last.foul) : last.pots.length ? t('Embocadas', 'Potted') + ' ' + last.pots.join(', ') : t('Sin embocar', 'No pots')}`;
  }

  const area = document.createElement('section');
  area.className = 'match';
  area.hidden = true;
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
 <header class="bar top"><div id="status" role="status"></div><small role="status" id="linkState"></small>
</header>
 <div id="events"></div>
 <footer class="bar bottom"><select id="camera" aria-label="${t('Cámara', 'Camera')}">${cameras.map((c, i) => `<option value="${i}">${c}</option>`).join('')}</select>
 <div id="actions"></div><span id="details"></span>${button('pause', t('Pausa', 'Pause'))}<span id="issue" role="alert"></span></footer>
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
  const show = presentation(
    engine,
    (id) => (view ?? flat)?.anchor(id) ?? null,
    (id, clear, n) => view?.burst(id, clear, n),
    session,
  );
  const spin = { x: 0, y: 0 };
  let livePause = false;
  let totals: Record<string, number> = {};
  const fallback = () => {
    show.cancel();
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
        true,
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
    show.cancel();
    view?.camera(Number(camera.value));
    canvas.focus();
  };
  function place(pos: Vec2) {
    if (!session.canAct) return;
    try {
      session.play({ place: { x: pos.x, z: pos.z } });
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
    if (!session.canAct || engine.phase !== 'aiming' || dialog.open || !Number.isFinite(angle))
      return;
    const radians = (angle * Math.PI) / 180;
    session.play({
      shot: {
        angle: Math.atan2(Math.sin(radians), Math.cos(radians)),
        power: power / 100,
        spin: { ...spin },
      },
    });
    refresh();
  }
  area.addEventListener('pointerdown', (e) => {
    if (!session.canAct || e.target !== canvas || !e.isPrimary || e.button !== 0) return;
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
  const canPause = () => !['simulating', 'evaluating'].includes(engine.phase);
  function modal(title: string, html: string) {
    delete dialog.dataset.outcome;
    dialog.innerHTML = `<h2 id="heading">${title}</h2>${html}`;
    if (!dialog.open) dialog.showModal();
  }
  function pause() {
    if (!canPause() || dialog.open) return;
    paused = engine.snapshot();
    livePause = !!session.remote || engine.phase === 'playback';
    show.cancel();
    view?.cancel();
    club.apply(true);
    if (!livePause) engine.suspend();
    modal(
      t('Pausa', 'Pause'),
      `${paused ? breakdown(paused, session.names) : ''}<p>${instructions()}</p>${button('return', t('Seguir', 'Resume'), true)}${button('sound', muted ? t('Activar sonido', 'Enable sound') : t('Silenciar', 'Mute'))}
 ${button('customize', t('Ajustes', 'Settings'))}${session.remote ? '' : button('restart', t('Reiniciar', 'Restart')) + button('save', t('Guardar y salir', 'Save and exit'))}${button('quit', t('Abandonar', 'Abandon'))}`,
    );
  }
  function resume() {
    if (!paused) return;
    const snapshot = paused;
    paused = null;
    dialog.close();
    club.apply(false);
    if (!livePause) engine.restore(snapshot);
    livePause = false;
    now = performance.now();
    refresh();
  }
  dialog.oncancel = (event) => {
    event.preventDefault();
    resume();
  };
  function finish(g: EngineSnapshot) {
    const a = g.sides.player,
      b = g.sides.cpu;
    const final =
      session.names && g.winner
        ? t('Victoria · ', 'Victory · ') + who(g.winner)
        : g.run
          ? t('Fin de la run', 'Run over')
          : g.winner === 'player'
            ? t('¡Victoria!', 'Victory!')
            : g.winner === 'cpu'
              ? t('Derrota', 'Defeat')
              : t('Empate', 'Draw');
    const reason = session.remote?.conceded
      ? t('Abandono', 'Forfeit')
      : g.run
        ? t('Sin tiros', 'Out of shots')
        : g.style === 'chaos'
          ? a.score + ' – ' + b.score
          : g.last?.shooter !== g.winner
            ? t('Bola decisiva ilegal', 'Illegal game ball')
            : t('Bola decisiva legal', 'Legal game ball');
    modal(
      final,
      `<strong>${mode(g)}${g.run || session.names ? '' : ' · CPU ' + levelNames()[levels.indexOf(g.cpuLevel)]}</strong><p>${g.winner ? t('Ganador', 'Winner') + ' · ' + who(g.winner) + '<br>' : ''}${reason}<br>${result(g)}</p>
 ${stats(g, session.names)}<small>${Math.round(session.elapsed / 1000)} s</small>
 ${board(g, session.names)}${breakdown(g, session.names)}${session.remote ? '<p role="status" id="rematchState"></p>' : ''}<div class="resultActions">${button('again', g.run ? t('Nueva run', 'New run') : t('Revancha', 'Rematch'), true)}${session.remote || g.run ? '' : button('newMatch', t('Nueva partida', 'New match'))}${button('exit', t('Volver al menú', 'Back to menu'))}</div>`,
    );
    dialog.dataset.outcome = g.winner ?? (g.run ? 'cpu' : 'draw');
  }
  function refresh() {
    if (paused || !active) return;
    previousLock = session.locked;
    const evaluated = lastPhase === 'playback' && engine.phase !== 'playback';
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
    const status = byId('status');
    const current = engine.turn ?? g.turn;
    const info =
      session.names && (phase === 'placing' || phase === 'aiming')
        ? who(current) +
          ' · ' +
          (phase === 'placing'
            ? turn
            : session.controller(current) === 'remote'
              ? t('Apuntando', 'Aiming')
              : t('Al tiro', 'To shoot'))
        : phase === 'playback'
          ? who(current) + ' · ' + t('En juego', 'In play')
          : turn;
    status.innerHTML = hud({ ...g, turn: current }, info, mode(g), result(g), session.names);
    for (const el of status.querySelectorAll<HTMLElement>('[data-total]')) {
      const key = el.dataset.total!;
      const next = Number(el.textContent);
      animateTotal(el, totals[key] ?? next);
      totals[key] = next;
    }
    byId('details').innerHTML =
      breakdown(g, session.names) && canPause() ? button('score', t('Puntos', 'Points')) : '';
    byId<HTMLButtonElement>('pause').disabled = !canPause();
    byId('zone').toggleAttribute('hidden', phase !== 'placing');
    const focused = actions.contains(document.activeElement);
    actions.innerHTML = '';
    if ((phase === 'placing' || phase === 'aiming') && !session.canAct) {
      actions.textContent = session.locked ? who(current) : (session.remote?.status ?? '');
    } else if (phase === 'placing') {
      actions.innerHTML = `<strong>${g.isBreak ? t('Coloca la blanca en la zona de saque', 'Place inside the break zone') : t('Coloca la blanca en el paño', 'Place the cue ball on the cloth')}</strong>${button('place', t('Posición automática', 'Auto place'), true)}`;
    } else if (phase === 'aiming') {
      actions.innerHTML = `<button id="spin" aria-label="${t('Efecto de la blanca. Flechas para ajustar y espacio para centrar', 'Cue spin. Adjust with arrows and centre with space')}" title="${t('Efecto', 'Spin')}"><i></i></button><label>${t('Ángulo', 'Angle')} ° <input id="angle" type="number" step="0.1" value="${angle.toFixed(3)}"></label>
 <label>${t('Potencia', 'Power')} <input id="power" type="range" min="3" max="100" value="${power}"><output id="percent">${power}%</output></label>
 ${button('shoot', t('Disparar', 'Shoot'), true)}`;
      const pad = byId('spin');
      const setSpin = (x: number, y: number) => {
        const d = Math.max(1, Math.hypot(x, y));
        spin.x = x / d;
        spin.y = y / d;
        pad.style.setProperty('--x', spin.x * 38 + 50 + '%');
        pad.style.setProperty('--y', 50 - spin.y * 38 + '%');
        pad.setAttribute(
          'aria-description',
          Math.round(100 * spin.x) + '%, ' + Math.round(100 * spin.y) + '%',
        );
      };
      setSpin(spin.x, spin.y);
      pad.onpointerdown = (e) => {
        const rect = pad.getBoundingClientRect();
        setSpin(
          ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          (0.5 - (e.clientY - rect.top) / rect.height) * 2,
        );
      };
      pad.onkeydown = (e) => {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault();
          setSpin(
            spin.x + (e.key === 'ArrowRight' ? 0.1 : e.key === 'ArrowLeft' ? -0.1 : 0),
            spin.y + (e.key === 'ArrowUp' ? 0.1 : e.key === 'ArrowDown' ? -0.1 : 0),
          );
        } else if (e.key === ' ' || e.key === 'Enter') setSpin(0, 0);
      };
      byId('power').style.setProperty('--power', power + '%');
      byId('angle').oninput = () => {
        angle = Number(byId<HTMLInputElement>('angle').value);
      };
      byId('power').oninput = () => {
        power = Number(byId<HTMLInputElement>('power').value);
        byId('power').style.setProperty('--power', power + '%');
        byId('percent').textContent = power + '%';
      };
    } else if (phase === 'playback')
      actions.innerHTML =
        button('skip', t('Saltar tiro', 'Skip shot')) +
        button('cut', t('Saltar cámara', 'Skip camera'));
    else if (phase === 'cpu_turn' && lastError)
      actions.innerHTML = button('retry', t('Reintentar CPU', 'Retry CPU'));
    else if (phase === 'game_over') finish(g);
    else if (g.run && ['round_end', 'reward', 'shop'].includes(phase))
      modal(t('Ronda superada', 'Round won') + ' · ' + g.run.round, roundSummary(g));
    if (evaluated) {
      for (const orb of status.querySelectorAll('.orb.gone')) {
        const id = Number(orb.querySelector('i')?.textContent);
        if (g.last?.pots.includes(id)) orb.classList.add('new');
      }
      const coins = byId('coins');
      if (coins) animateTotal(coins, 0);
    }
    if (phase === 'playback') byId('cut').hidden = !show.sample();
    if (focused) canvas.focus();
  }
  function open() {
    area.hidden = false;
    livePause = false;
    totals = {};
    show.reset();
    view?.reset();
    club.apply(false);
    club.clock.state = 'aim';
    spin.x = spin.y = 0;
    now = performance.now();
    active = true;
    paused = null;
    dialog.close();
    if (engine.phase === 'round_intro') engine.beginRound();
    angle = 0;
    power = 85;
    refresh();
    if (!dialog.open) {
      const cpu = engine.turn === 'cpu';
      show.announce(
        session.names
          ? t('Turno de ', 'Turn · ') + who(engine.turn!)
          : cpu
            ? t('Turno de la CPU', 'CPU turn')
            : t('Tu turno', 'Your turn'),
        engine.isBreak ? t('Saque', 'Break') : mode(engine.snapshot()!),
        cpu ? 'cpu' : 'turn',
      );
      club.play('start');
    }
    canvas.focus();
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(loop);
  }
  async function exit(clear: boolean, setup = false) {
    await autosave.flush();
    if (session.names) await session.close(clear);
    else if (clear) {
      if (paused) {
        if (livePause) engine.suspend();
        await app.saves.clearGame();
      } else engine.backToMenu();
    } else engine.suspend();
    active = false;
    show.cancel();
    view?.cancel();
    club.apply(false);
    club.clock.state = 'menu';
    paused = null;
    area.hidden = true;
    dialog.close();
    cancelAnimationFrame(frameId);
    await autosave.flush();
    home(setup);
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
      show.skip();
      view?.cancel();
      engine.skipPlayback();
      refresh();
    }
    if (id === 'retry') {
      engine.retryCpuTurn();
      refresh();
    }
    if (id === 'cut') {
      show.cancel();
      view?.cancel();
      canvas.focus();
    }
    if (id === 'customize') {
      modal(
        t('Ajustes', 'Settings'),
        controls() +
          button('applyMatch', t('Aplicar', 'Apply'), true) +
          button('return', t('Cancelar', 'Cancel')),
      );
      bindControls();
    }
    if (id === 'applyMatch') {
      if (!applySettings()) issue(t('Preferencia temporal', 'Temporary preference'));
      view?.quality(profile);
      resume();
    }
    if (id === 'pause') pause();
    if (id === 'return') resume();
    if (id === 'sound') {
      muted = !muted;
      club.apply(true, muted);
      byId('sound').textContent = muted
        ? t('Activar sonido', 'Enable sound')
        : t('Silenciar', 'Mute');
    }
    if (id === 'save') await exit(false);
    if (
      id === 'quit' &&
      (await ask(
        t('¿Abandonar y borrar la partida?', 'Abandon and clear this game?'),
        t('Abandonar', 'Abandon'),
      ))
    )
      await exit(true);
    if (id === 'newMatch') await exit(true, true);
    if (id === 'exit') await exit(true);
    if (id === 'again' || id === 'restart') {
      if (session.remote) {
        session.remote.rematch();
        byId('rematchState').textContent = t('Esperando al rival…', 'Waiting for opponent…');
        byId<HTMLButtonElement>('again').disabled = true;
        return;
      }
      const g = paused ?? engine.snapshot()!;
      engine.suspend();
      session.configure(session.names);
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
    if (!session.canAct || engine.phase !== 'aiming') return;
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
  let previewTime = 0,
    lastAim = '';
  function loop(time: number) {
    if (!active) return;
    if (settings.fps && time - now < 1000 / settings.fps - 0.7) {
      frameId = requestAnimationFrame(loop);
      return;
    }
    const dt = Math.max(0, Math.min(0.25, (time - now) / 1000));
    now = time;
    if (!dialog.open) {
      const pressure = show.step(dt);
      engine.update(dt);
      const clip = show.sample();
      if (lastPhase === 'playback') {
        const cut = byId('cut');
        const hidden = !clip || reduced();
        if (cut && cut.hidden !== hidden) cut.hidden = hidden;
      }

      if (
        previousLock !== session.locked ||
        lastPhase !== engine.phase ||
        lastError !== engine.lastCpuDecisionError
      )
        refresh();
      const radians = (angle * Math.PI) / 180;
      const link = session.remote;
      if (
        link &&
        session.canAct &&
        engine.phase === 'aiming' &&
        time >= previewTime &&
        Number.isFinite(radians)
      ) {
        previewTime = time + 250;
        const key = [angle, power, spin.x, spin.y].join('/');
        if (lastAim !== key) {
          link.preview({
            angle: Math.atan2(Math.sin(radians), Math.cos(radians)),
            power: power / 100,
            spin: { ...spin },
          });
          lastAim = key;
        }
      } else if (engine.phase !== 'aiming') lastAim = '';
      const aim = link?.aim;
      if (view) {
        try {
          view(
            dt,
            aim?.angle ?? radians,
            aim?.power ?? power / 100,
            clip,
            pressure,
            aim?.spin ?? spin,
          );
        } catch (error) {
          console.warn('Switching to canvas after render failure', error);
          fallback();
        }
      } else {
        flat!(dt, aim?.angle ?? radians);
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
  return {
    open,
    refresh,
    exit,
    quality: (next: Profile) => {
      profile = next;
      view?.quality(next);
    },
  };
}
