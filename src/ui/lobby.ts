import './validation-policy';
import { MatchSession, players } from '../match-session';
import { controls, bindControls, applySettings } from './settings';
import { ask } from './ask';
import { isolated, prepareWorkers } from '../adapters/workers';
import { club } from '../audio/club';
import { rack } from './hud';
import { plan } from '../run';
import type { mountMatch } from './match-view';
import { createApp, workerUrls } from '../app';
import { MemoryStore } from '../storage/key-value-store';
import {
  instructions,
  byId,
  t,
  remember,
  preference,
  options,
  qualityOptions,
  button,
  value,
  levels,
  styles,
  variants,
  levelNames,
  type Profile,
} from './preferences';
import type { DuelStyle, Variant } from '../rules/types';
import type { CpuLevel } from '@shared';

export async function lobby(profile: Profile, saved: boolean) {
  await prepareWorkers(workerUrls);
  const app = await createApp(undefined, true);
  const { engine, saves, loadResult } = app;
  const session = new MatchSession(engine, app.store);
  let kindOfGame = 'duel';
  const menu = byId('menu');
  const back = () => button('back', t('Volver', 'Back'));
  const show = (html: string) => {
    menu.innerHTML = html;
    menu
      .closest('.lobby')
      ?.classList.toggle('setup', !!menu.querySelector('#play,#options,#roomNotice'));
    menu.scrollTop = 0;
    menu.querySelector<HTMLElement>('button:enabled,input:checked')?.focus({ preventScroll: true });
  };
  const notice = (message: string) => {
    byId('notice').textContent = message;
  };
  if (!saved || app.store instanceof MemoryStore)
    notice(
      t(
        'Almacenamiento bloqueado. El progreso solo durará esta sesión.',
        'Storage is blocked. Progress lasts only for this session.',
      ),
    );
  else if (
    loadResult.status === 'recovered' ||
    (loadResult.status === 'ok' && loadResult.fromBackup)
  )
    notice(
      t(
        'Guardado incompatible o dañado. Se ha apartado la copia y se usará la anterior si existe.',
        'Save damaged or incompatible. It was set aside. A previous copy is used if available.',
      ),
    );
  else if (loadResult.status === 'ok' && loadResult.migratedFrom !== null)
    notice(
      t(
        'Guardado actualizado. Se conserva la ronda en curso. Las estadísticas nuevas empiezan en cero.',
        'Save upgraded. The current round is preserved. New statistics start at zero.',
      ),
    );
  let game: ReturnType<typeof mountMatch> | undefined;
  function home(configure = false) {
    menu.onchange = null;
    byId('pocket').querySelector<HTMLElement>('.lobby')!.hidden = false;
    if (configure) return setup();
    const r = saves.data?.game?.run;
    const start = plan(1);
    show(`<h2>${t('Nueva partida', 'New game')}</h2>
 ${button('duel', t('Contra CPU', 'CPU duel'), true)}
 ${button('local', t('Multijugador local', 'Local multiplayer') + '<small>' + t('Dos jugadores · Una pantalla', 'Two players · One screen') + '</small>')}
 ${button('online', t('Multijugador online', 'Online multiplayer') + '<small>' + t('Partida rápida · Salas · Ranking', 'Quick match · Rooms · Ranking') + '</small>')}
 ${button('run', t('Nueva run', 'New run') + '<small>' + t('Acto 1 · Ronda 1', 'Act 1 · Round 1') + ' · ' + start.target + ' pts · ' + start.shots + ' ' + t('tiros', 'shots') + '</small>')}
 ${button('sandbox', t('Mesa libre · IGNITE', 'Free play · IGNITE'))}
 ${button('resume', t('Continuar partida', 'Continue game') + (r ? '<small>' + t('Ronda ', 'Round ') + r.round + ' · ' + r.score + '/' + r.target + ' pts · ' + r.coins + ' ' + t('monedas', 'coins') + '</small>' : ''))}
 <div class="utilities">
 ${button('settings', t('Ajustes', 'Settings'))}
 ${button('help', t('Controles', 'Controls'))}
 </div>`);
    byId<HTMLButtonElement>('resume').disabled = !saves.data?.game;
  }
  function tableOptions() {
    return `${options('style', t('Modalidad', 'Mode'), styles, [t('Clásico', 'Classic'), 'Chaos'], preference('style', styles))}
 ${options('variant', t('Mesa', 'Table'), variants, [rack(false) + t('Bola 8', '8-ball'), rack(true) + t('Bola 9', '9-ball')], preference('variant', variants))}`;
  }
  function setup() {
    const local = kindOfGame === 'local';
    const nameField = (i: number) =>
      `<label>${t('Jugador ', 'Player ') + i}<input id="p${i}" maxlength="18" value="${t('Jugador ', 'Player ') + i}"></label>`;
    show(`<h2>${local ? t('Duelo local', 'Local duel') : t('Duelo contra CPU', 'CPU duel')}</h2>
 ${local ? '<div class="versus">' + nameField(1) + nameField(2) + '</div>' + options('palette', t('Colores', 'Colors'), ['club', 'ice'], [t('Menta / Coral', 'Mint / Coral'), t('Cielo / Oro', 'Sky / Gold')], 'club') : ''}
 ${tableOptions()}
 ${local ? '' : options('level', 'CPU', levels, levelNames(), preference('level', levels))}
 <p id="rules"></p>
 <details><summary>${t('Partida reproducible', 'Repeatable game')}</summary><label>${t('Semilla opcional', 'Optional seed')} <input id="seed" maxlength="40"></label></details>
 ${button('play', t('Jugar', 'Play'), true)}${local ? button('resumeLocal', t('Continuar duelo local', 'Resume local duel')) : ''}${back()}`);
    if (local) {
      const resume = byId<HTMLButtonElement>('resumeLocal');
      resume.disabled = true;
      void session.saved().then((saved) => {
        if (!saved) return;
        resume.disabled = false;
        resume.textContent += ' · ' + saved.players.player.name + ' / ' + saved.players.cpu.name;
      });
    }
    const explain = () => {
      byId('rules').textContent =
        value('style') === 'chaos'
          ? t(
              'Seis tiros por persona, por turnos. Gana quien sume más puntos.',
              'Six shots each, alternating. Highest score wins.',
            )
          : value('variant') === 'eight'
            ? t(
                'Emboca tu grupo y luego la 8. Meter la 8 en el saque supone perder.',
                'Pot your group, then the 8. Potting the 8 on the break loses.',
              )
            : t(
                'Toca primero la bola más baja. Meter la 9 con falta supone perder.',
                'Hit the lowest number first. Potting the 9 on a foul loses.',
              );
    };
    menu.onchange = explain;
    explain();
  }
  async function start(kind: string) {
    const local = kind === 'resumeLocal' || (kind === 'play' && kindOfGame === 'local');
    const savedLocal = local ? await session.saved() : null;
    const names =
      local && kind === 'play'
        ? players.safeParse({
            player: {
              name: byId<HTMLInputElement>('p1').value,
              color: value('palette') === 'club' ? 'mint' : 'sky',
            },
            cpu: {
              name: byId<HTMLInputElement>('p2').value,
              color: value('palette') === 'club' ? 'coral' : 'gold',
            },
          })
        : null;
    if (names && !names.success) {
      byId('rules').textContent = t(
        'Elige dos nombres distintos. Usa letras, números, espacios, punto, guion o guion bajo.',
        'Choose distinct names with letters, digits, spaces, dots, dashes or underscores.',
      );
      return;
    }
    if (
      local &&
      kind === 'play' &&
      savedLocal &&
      savedLocal.game.phase !== 'game_over' &&
      !(await ask(
        t('¿Reemplazar el duelo local?', 'Replace the local duel?'),
        t('Reemplazar', 'Replace'),
      ))
    )
      return;
    if (
      !local &&
      kind !== 'resume' &&
      saves.data?.game &&
      saves.data.game.phase !== 'game_over' &&
      !(await ask(
        t('¿Sustituir la partida guardada?', 'Replace your saved game?'),
        t('Sustituir', 'Replace'),
      ))
    )
      return;
    const duel =
      kind === 'play'
        ? {
            level: (local ? 'normal' : value('level')) as CpuLevel,
            style: value('style') as DuelStyle,
            variant: value('variant') as Variant,
          }
        : null;
    const seed = byId<HTMLInputElement>('seed')?.value.trim() || undefined;
    menu.onchange = null;
    show('<h2 class="loading">' + t('Preparando la mesa…', 'Preparing table…') + '</h2>');
    if (!game) game = (await import('./match-view')).mountMatch(app, profile, home, session);
    if (kind === 'resumeLocal' && savedLocal) {
      session.configure(savedLocal.players, undefined, savedLocal.elapsed);
      engine.restore(savedLocal.game);
    } else {
      if (!local) kindOfGame = 'duel';
      session.configure(names?.data);
      if (duel) {
        for (const [key, val] of Object.entries(duel))
          if (!local || key !== 'level') remember(key, val);
        engine.startDuel(duel.level, seed, duel.variant, duel.style);
      } else if (kind === 'run') engine.startRun();
      else engine.restore(saves.data!.game!);
    }
    byId('pocket').querySelector<HTMLElement>('.lobby')!.hidden = true;
    game.open();
  }
  menu.onclick = async (e) => {
    const id = (e.target as HTMLElement).closest('button')?.id;
    if (!id) return;
    menu.onchange = null;
    if (id === 'duel' || id === 'local') {
      kindOfGame = id;
      setup();
    }
    if (id === 'online') {
      show('<h2>' + t('Preparando sala…', 'Preparing room…') + '</h2>');
      try {
        const { onlineDuel } = await import('./private-duel');
        if (!game) game = (await import('./match-view')).mountMatch(app, profile, home, session);
        onlineDuel(session, game, show, home, tableOptions());
      } catch {
        home();
        notice(t('Error al abrir la sala.', 'Could not open room.'));
      }
    }
    if (id === 'settings') {
      show(
        `<h2>${t('Ajustes', 'Settings')}</h2>${qualityOptions(profile)}${controls()}${button('apply', t('Aplicar', 'Apply'), true)}${back()}`,
      );
      bindControls();
    }
    if (id === 'apply') {
      applySettings();
      club.apply();
      profile = value('quality') as Profile;
      if (!remember('quality', profile)) notice(t('Preferencia temporal', 'Temporary preference'));
      game?.quality(profile);
      home();
    }
    if (id === 'back') home();
    if (id === 'help')
      show(`<h2>${t('Controles', 'Controls')}</h2><p>${instructions()}</p>${back()}`);
    if (id === 'sandbox') {
      club.dispose();
      if (game) {
        location.href = '?sandbox';
        return;
      }
      document.body.innerHTML = `<canvas aria-label="Pocket Chaos"></canvas><div id="ui"></div>`;
      const { sandbox } = await import('../adapters/ignite/sandbox');
      sandbox(profile);
    }
    if (['run', 'resume', 'play', 'resumeLocal'].includes(id)) {
      try {
        await start(id);
      } catch (error) {
        console.error(error);
        engine.suspend();
        home();
        notice(
          t('No se pudo abrir la mesa. Prueba en Bajo.', 'Could not open the table. Try Low.'),
        );
      }
    }
  };
  home();
  // Without a service worker, load the remaining screens now so offline modes survive a lost network.
  if (isolated)
    void Promise.all([
      import('./match-view'),
      import('./private-duel'),
      import('../adapters/ignite/sandbox'),
    ]).catch(() => undefined);
  if (location.search === '?sandbox') byId('sandbox').click();
}
