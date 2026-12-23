import './validation-policy';
import { MatchSession, players } from '../match-session';
import { controls, bindControls, applySettings, reloadSettings } from './settings';
import { ask, choose } from './ask';
import { clubEntry } from './club-entry';
import { isolated, prepareWorkers } from '../adapters/workers';
import { ClubAccount, ClubError } from '../adapters/club';
import { Progress } from '../adapters/progress';
import { club as audio } from '../audio/club';
import { rack } from './hud';
import { plan } from '../run';
import type { mountMatch } from './match-view';
import { createApp, workerUrls } from '../app';
import { pageStore } from '../storage/page-store';
import { tabStore } from '../storage/tab-store';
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
  profiles,
  type Profile,
} from './preferences';
import type { DuelStyle, Variant } from '../rules/types';
import type { CpuLevel } from '@shared';

const openKey = 'pocket.open';

export async function lobby(profile: Profile) {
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
    byId('progress').textContent = '';
    menu.scrollTop = 0;
    menu.querySelector<HTMLElement>('button:enabled,input:checked')?.focus({ preventScroll: true });
  };
  const notice = (message: string) => {
    byId('notice').textContent = message;
  };
  if (loadResult.status === 'recovered' || (loadResult.status === 'ok' && loadResult.fromBackup))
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

  // ---------------------------------------------------------------- progress
  const root = new URL('./', location.href);
  const club = new ClubAccount(root, 'pocket.club:' + root.pathname);
  let accounts = false,
    entry: AbortController | undefined;
  const progress = new Progress(club, () => status());
  /** Says where the progress really is. Only the main menu shows it. */
  function status() {
    const place = byId('progress');
    if (!byId('duel') || !place) return;
    const link = (id: string, label: string) => ' ' + button(id, label);
    const name = '<bdi></bdi>';
    const keep = link('keepProgress', t('Guardarlo en mi cuenta', 'Keep it in my account'));
    const again = link('keepProgress', t('Volver a entrar', 'Sign in again'));
    const retry = link('retryProgress', t('Reintentar', 'Retry'));
    const out = link('leaveAccount', t('Salir', 'Sign out'));
    const here = t('El progreso sigue en esta página.', 'Your progress is still in this page.');
    const texts = {
      page: {
        browser: '',
        page:
          t(
            'El progreso se pierde al cerrar o salir de esta página.',
            'Progress is lost when you close or leave this page.',
          ) + (accounts ? keep : ''),
        none: t(
          'Este navegador no deja guardar nada. El progreso se pierde al recargar.',
          'This browser keeps nothing. Progress is lost on reload.',
        ),
      }[pageStore.place],
      saving: t('Guardando en tu cuenta…', 'Saving to your account…'),
      saved:
        (progress.player?.guest
          ? t(
              'Progreso guardado como invitado. Solo se recupera desde este navegador',
              'Progress saved as a guest. Only this browser can recover it',
            )
          : t('Progreso guardado en tu cuenta', 'Progress saved to your account')) +
        ' · ' +
        name +
        '.' +
        out,
      waiting: t('Tu cuenta no responde.', 'Your account does not answer.') + ' ' + here + retry,
      choose:
        t(
          'Tu cuenta y esta página tienen progresos distintos.',
          'Your account and this page have different progress.',
        ) + link('chooseProgress', t('Elegir', 'Choose')),
      expired:
        t('Tu sesión del club ha terminado.', 'Your club session ended.') + ' ' + here + again,
      outdated: t(
        'Tu cuenta tiene progreso de una versión más nueva. Recarga la página.',
        'Your account has progress from a newer version. Reload the page.',
      ),
      refused:
        t('No se ha podido guardar en tu cuenta.', 'Could not save to your account.') +
        ' ' +
        here +
        retry,
    };
    const html = texts[progress.state];
    // Announce only what changes.
    if (place.dataset.shown === html && place.childNodes.length) return;
    place.dataset.shown = html;
    place.innerHTML = html;
    const who = place.querySelector('bdi');
    if (who) who.textContent = progress.player?.name ?? '';
  }
  /** Shows what the account brought: a different save, language or settings. */
  async function reread() {
    await saves.load();
    reloadSettings();
    audio.apply();
    profile = preference('quality', profiles);
    document.documentElement.lang = preference('lang', ['es', 'en']);
    game?.quality(profile);
    if (byId('duel')) home();
  }
  const inMenu = () => !!byId('duel');
  async function meet() {
    if (await progress.meet(inMenu)) await reread();
    else if (progress.state === 'choose' && inMenu()) await decide();
  }
  async function decide() {
    const when = progress.savedAt ? new Date(progress.savedAt).toLocaleString() : '';
    const answer = await choose(
      t('Tu cuenta ya tiene progreso', 'Your account already has progress') +
        (when ? ' (' + when + ')' : '') +
        t(
          ', distinto del de esta página. ¿Cuál quieres conservar?',
          ', different from this page. Which one do you want to keep?',
        ),
      [
        ['account', t('El de mi cuenta', 'My account’s')],
        ['page', t('El de esta página', 'This page’s')],
      ],
    );
    if ((answer === 'account' || answer === 'page') && (await progress.resolve(answer, inMenu)))
      await reread();
  }
  async function enter() {
    const control = (entry = new AbortController());
    const panel = (html: string, message: string) => {
      show(
        `<h2>${t('Guardar progreso', 'Keep progress')}</h2><p id="roomNotice" role="status"></p>${html}`,
      );
      byId('roomNotice').textContent = message;
    };
    try {
      await clubEntry(club, panel, control.signal);
      if (control.signal.aborted) return;
      home();
    } catch (error) {
      if (control.signal.aborted) return;
      home();
      notice(
        error instanceof ClubError && !error.temporary
          ? t('No se ha aprobado la entrada.', 'The entry was not approved.')
          : t('El club no responde. Vuelve a intentarlo.', 'The club does not answer. Try again.'),
      );
    }
  }
  byId('progress').onclick = async (e) => {
    const id = (e.target as Element).closest('button')?.id;
    if (id) notice('');
    if (id === 'keepProgress') await enter();
    if (id === 'retryProgress') await meet();
    if (id === 'chooseProgress') await decide();
    if (id === 'leaveAccount') await signOut();
  };
  async function signOut() {
    if (await progress.leave()) await reread();
  }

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
    status();
    if (progress.pending) void meet();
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
        onlineDuel(session, game, show, home, tableOptions(), progress, signOut);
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
      audio.apply();
      profile = value('quality') as Profile;
      remember('quality', profile);
      game?.quality(profile);
      home();
    }
    if (id === 'back') home();
    if (id === 'cancelEntry' && entry) {
      entry.abort();
      entry = undefined;
      home();
    }
    if (id === 'help')
      show(`<h2>${t('Controles', 'Controls')}</h2><p>${instructions()}</p>${back()}`);
    if (id === 'sandbox') {
      audio.dispose();
      if (game) {
        // A reload keeps what this page remembers. A sandboxed page would lose it by changing its address.
        if (tabStore.set(openKey, 'sandbox')) location.reload();
        else location.href = '?sandbox';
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
  void club.available().then((found) => {
    accounts = found;
    status();
  });
  // Without a service worker, load the remaining screens now so offline modes survive a lost network.
  if (isolated)
    void Promise.all([
      import('./match-view'),
      import('./private-duel'),
      import('../adapters/ignite/sandbox'),
    ]).catch(() => undefined);
  if (location.search === '?sandbox' || tabStore.get(openKey) === 'sandbox') {
    tabStore.set(openKey);
    byId('sandbox').click();
  }
}
