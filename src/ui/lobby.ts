import { controls, bindControls, applySettings } from './settings';
import { club } from '../audio/club';
import { rack } from './hud';
import { plan } from '../run';
import type { mountMatch } from './match-view';
import { createApp } from '../app';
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
  const app = await createApp(undefined, true);
  const { engine, saves, loadResult } = app;
  const menu = byId('menu');
  const back = () => button('back', t('Volver', 'Back'));
  const show = (html: string) => {
    menu.innerHTML = html;
    menu.closest('.lobby')?.classList.toggle('setup', !!menu.querySelector('#play,#options'));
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
  function home() {
    byId('pocket').querySelector<HTMLElement>('.lobby')!.hidden = false;
    const r = saves.data?.game?.run;
    const start = plan(1);
    show(`<h2>${t('Nueva partida', 'New game')}</h2>
 ${button('duel', t('Duelo contra CPU', 'CPU duel'), true)}
 ${button('run', t('Nueva run', 'New run') + '<small>' + t('Acto 1 · Ronda 1', 'Act 1 · Round 1') + ' · ' + start.target + ' pts · ' + start.shots + ' ' + t('tiros', 'shots') + '</small>')}
 ${button('sandbox', t('Mesa libre · IGNITE', 'Free play · IGNITE'))}
 ${button('resume', t('Continuar partida', 'Continue game') + (r ? '<small>' + t('Ronda ', 'Round ') + r.round + ' · ' + r.score + '/' + r.target + ' pts · ' + r.coins + ' ' + t('monedas', 'coins') + '</small>' : ''))}
 <div class="utilities">
 ${button('settings', t('Ajustes', 'Settings'))}
 ${button('help', t('Controles', 'Controls'))}
 </div>`);
    byId<HTMLButtonElement>('resume').disabled = !saves.data?.game;
  }
  function setup() {
    show(`<h2>${t('Duelo contra CPU', 'CPU duel')}</h2>
 ${options('style', t('Modalidad', 'Mode'), styles, [t('Clásico', 'Classic'), 'Chaos'], preference('style', styles))}
 ${options('variant', t('Mesa', 'Table'), variants, [rack(false) + t('Bola 8', '8-ball'), rack(true) + t('Bola 9', '9-ball')], preference('variant', variants))}
 ${options('level', 'CPU', levels, levelNames(), preference('level', levels))}
 <p id="rules"></p>
 <details><summary>${t('Partida reproducible', 'Repeatable game')}</summary><label>${t('Semilla opcional', 'Optional seed')} <input id="seed" maxlength="40"></label></details>
 ${button('play', t('Jugar', 'Play'), true)}${back()}`);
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
    if (
      kind !== 'resume' &&
      saves.data?.game &&
      saves.data.game.phase !== 'game_over' &&
      !confirm(t('¿Sustituir la partida guardada?', 'Replace your saved game?'))
    )
      return;
    const duel =
      kind === 'play'
        ? {
            level: value('level') as CpuLevel,
            style: value('style') as DuelStyle,
            variant: value('variant') as Variant,
          }
        : null;
    const seed = byId<HTMLInputElement>('seed')?.value.trim() || undefined;
    menu.onchange = null;
    show('<h2 class="loading">' + t('Preparando la mesa…', 'Preparing table…') + '</h2>');
    if (!game) game = (await import('./match-view')).mountMatch(app, profile, home);
    if (duel) {
      for (const [key, val] of Object.entries(duel)) remember(key, val);
      engine.startDuel(duel.level, seed, duel.variant, duel.style);
    } else if (kind === 'run') engine.startRun();
    else engine.restore(saves.data!.game!);
    byId('pocket').querySelector<HTMLElement>('.lobby')!.hidden = true;
    game.open();
  }
  menu.onclick = async (e) => {
    const id = (e.target as HTMLElement).closest('button')?.id;
    if (!id) return;
    menu.onchange = null;
    if (id === 'duel') setup();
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
    if (['run', 'resume', 'play'].includes(id)) {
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
  if (location.search === '?sandbox') byId('sandbox').click();
}
