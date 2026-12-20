import type { Players } from '../match-session';
import type { EngineSnapshot } from '../engine/game-engine';
import { CHAOS_SHOTS } from '../engine/match';
import { t, levelNames, levels } from './preferences';
import { countTo } from '../ignite/sdk/presentation';
import { settings, reduced } from './settings';
import { plan } from '../run';
import { createGameRules } from '../rules';

const colors = [
  '#ffffef',
  '#ffbb17',
  '#2262dc',
  '#e73435',
  '#8d45c3',
  '#f87313',
  '#009863',
  '#98273d',
  '#141622',
];
export function ball(n: number, g?: EngineSnapshot, goal = false) {
  const gone = g?.physics.balls.find((b) => b.id === n)?.potted;
  const label = [
    n,
    n > 8 ? t('rayada', 'stripe') : n && n < 8 ? t('lisa', 'solid') : '',
    gone ? t('retirada', 'removed') : goal ? t('objetivo', 'target') : '',
  ].join(' ');
  return `<span role="img" aria-label="${label}" class="orb ${n > 8 ? 'stripe' : ''} ${gone ? 'gone' : goal ? 'goal' : ''}" style="--pigment:${colors[n > 8 ? n - 8 : n]}"><i>${n || ''}</i></span>`;
}
const ids = (start: number, n: number) => Array.from({ length: n }, (_, i) => start + i);
export function rack(nine: boolean) {
  const rows = nine ? [1, 2, 3, 2, 1] : [1, 2, 3, 4, 5];
  return `<svg aria-hidden="true" viewBox="0 0 58 58">${rows
    .map((n, i) =>
      ids(0, n)
        .map(
          (j) =>
            `<circle cx="${29 + 11 * (j - (n - 1) / 2)}" cy="${9 + i * 10}" r="5" fill="${i === 2 && j === 1 ? 'var(--gold)' : 'currentColor'}"/>`,
        )
        .join(''),
    )
    .join('')}</svg>`;
}
export function objective(g: EngineSnapshot) {
  if (g.run || (g.style === 'chaos' && g.variant === 'eight')) return;
  const targets = createGameRules().getLegalTargets({
    ...g,
    shooter: g.turn,
    state: g.rulesState,
    table: g.physics,
  });
  return targets.length === 1 ? targets[0] : undefined;
}
export function hud(g: EngineSnapshot, turn: string, mode: string, last: string, names?: Players) {
  const target = objective(g);
  const open = g.variant === 'eight' && !g.rulesState.groups.player;
  const classic = !g.run && g.style === 'classic';
  const row = (list: number[]) =>
    `<div class="balls">${list.map((id) => ball(id, g, target === id)).join('')}</div>`;
  const group = (s: 'cpu' | 'player') => {
    const solid = g.rulesState.groups[s] === 'solids';
    const list = ids(solid ? 1 : 9, 7);
    const remaining = list.filter((n) => !g.physics.balls.find((b) => b.id === n)?.potted).length;
    return `<small>${solid ? t('Lisas', 'Solids') : t('Rayadas', 'Stripes')} · ${remaining}/7</small>${row(list)}`;
  };
  const panel = (s: 'player' | 'cpu') => {
    const a = g.sides[s],
      human = s === 'player';
    const name =
      names?.[s].name ??
      (human ? t('Tú', 'You') : 'CPU · ' + levelNames()[levels.indexOf(g.cpuLevel)]);
    const fouls = a.fouls === 1 ? t('falta', 'foul') : t('faltas', 'fouls');
    return `<section class="side ${s} ${names?.[s].color ?? ''} ${g.turn === s ? 'active' : ''}"><b>${name}</b>${names && a.fouls ? '<small>' + a.fouls + ' ' + fouls + '</small>' : ''}
 ${
   classic
     ? !open && g.variant === 'eight'
       ? group(s)
       : `<small>${a.pots} ${t(a.pots === 1 ? 'embocada' : 'embocadas', 'potted')} · ${a.shots} ${a.shots === 1 ? t('tiro', 'shot') : t('tiros', 'shots')}</small>`
     : `<strong><span data-total="${s}">${g.run?.score ?? a.score}</span> pts</strong>
 <small>${t('Racha', 'Streak')} +${a.streak.k} · ×${(1 + 0.2 * a.streak.k).toFixed(1)} ${g.run ? '' : ' · ' + a.shots + '/' + CHAOS_SHOTS}</small>`
 }
 </section>`;
  };
  const r = g.run;
  const goal = target
    ? `${t('Objetivo', 'Target')} ${target}`
    : open && classic
      ? t('Mesa abierta', 'Open table')
      : '';
  const shared =
    g.variant === 'nine' ? row(ids(1, 9)) : open || !classic ? row(ids(1, 15)) : row([8]);
  return `${panel('player')}<section class="center">
 <small>${mode} ${goal ? ' · ' + goal : ''}</small>
 <strong>${turn}</strong>${shared}
 ${last ? `<small class="report">${last}</small>` : ''}</section>
 ${r ? `<section class="side run"><b>${t('Acto', 'Act')} ${plan(r.round).act} · ${r.shotsLeft} ${t('tiros', 'shots')}</b><progress aria-label="${t('Objetivo', 'Target')}" value="${r.score}" max="${r.target}"></progress><small>${r.target} pts · ${r.coins} ${t('monedas', 'coins')}</small></section>` : panel('cpu')}`;
}
export function stats(g: EngineSnapshot, names?: Players) {
  const a = g.sides.player,
    b = g.sides.cpu;
  const line = (name: string, x: number | undefined, y: number | undefined) =>
    `<tr><th>${name}</th><td>${x ?? '—'}</td>${g.run ? '' : '<td>' + (y ?? '—') + '</td>'}</tr>`;
  return `<table><thead><tr><th>${t('Partida', 'Match')}</th><th>${names?.player.name ?? t('Tú', 'You')}</th>${g.run ? '' : '<th>' + (names?.cpu.name ?? 'CPU') + '</th>'}</tr></thead><tbody>
 ${line(t('Embocadas', 'Potted'), a.pots, b.pots)}${line(t('Tiros', 'Shots'), a.shots, b.shots)}${line(t('Faltas', 'Fouls'), a.fouls, b.fouls)}
 ${line(t('Mejor combo', 'Best combo'), a.bestCombo, b.bestCombo)}
 ${g.run || g.style === 'chaos' ? line(t('Mejor racha', 'Best streak'), a.bestStreak, b.bestStreak) : ''}</tbody></table>`;
}
export function animateTotal(el: HTMLElement, from: number) {
  const total = Number(el.textContent);
  if (!(total > from) || !settings.hud || reduced()) return;
  const start = performance.now();
  el.classList.add('gain');
  const frame = (now: number) => {
    if (!el.isConnected) return;
    const p = (now - start) / 650;
    el.textContent = String(countTo(from, total, p));
    if (p < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
