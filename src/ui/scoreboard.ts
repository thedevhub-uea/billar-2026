import type { Players } from '../engine/session';
import { ball } from './hud';
import type { EngineSnapshot } from '../engine/game-engine';
import type { FoulType } from '@shared';
import { CHAOS_SHOTS } from '../engine/match';
import { plan, reward } from '../run';
import { t, button } from './preferences';

export function foulText(f: FoulType) {
  return {
    scratch: t('Blanca embocada', 'Scratch'),
    wrong_ball_first: t('Primera bola incorrecta', 'Wrong first ball'),
    no_contact: t('Sin contacto', 'No contact'),
    no_cushion_after_contact: t('Sin banda tras el contacto', 'No rail after contact'),
    ball_off_table: t('Bola fuera de mesa', 'Ball off table'),
  }[f];
}
export function board(g: EngineSnapshot, names?: Players) {
  const r = g.run;
  if (r)
    return `${r.score} / ${r.target} pts · ${r.shotsLeft} ${t('tiros', 'shots')} · ${r.coins} ${t('monedas', 'coins')} · ${t('Racha', 'Streak')} +${r.streak.k}`;
  if (g.style === 'classic') return '';
  return (['player', 'cpu'] as const)
    .map((s) => {
      const side = g.sides[s];
      return `${names?.[s].name ?? (s === 'cpu' ? 'CPU' : t('Tú', 'You'))} · ${side.score} pts · ${side.shots}/${CHAOS_SHOTS} · ${t('Racha', 'Streak')} +${side.streak.k}`;
    })
    .join(' / ');
}
export function breakdown(g: EngineSnapshot, names?: Players) {
  const details = (['player', 'cpu'] as const)
    .map((s) => {
      const b = g.sides[s].breakdown;
      if (!b) return '';
      const rows = b.perBall
        .map(
          (p) =>
            `<li>${ball(p.ball)} ${p.cushions} ${t('bandas', 'rails')} · ${p.basePoints} × ${p.orderFactor.toFixed(1)} = ${Math.round(p.pointsAwarded)}</li>`,
        )
        .join('');
      const abilities = b.abilityMultipliers.map((m) => m.value).reduce((a, c) => a * c, 1);
      return `<h3>${names?.[s].name ?? (s === 'cpu' ? 'CPU' : t('Tú', 'You'))} · +${b.total} pts</h3>${b.suppressionReason ? foulText(b.suppressionReason) : ''}
 <ul>${rows}</ul>${t('Racha', 'Streak')} +${b.streak.after.k} · Combo ×${b.simultaneous} · Chaos Clear ×${b.chaosClearMultiplier} · ${t('Habilidades', 'Abilities')} ×${abilities}
 <br>Subtotal ${Math.round(b.subtotal)} · Total ${b.total}`;
    })
    .join('');
  return details
    ? `<details><summary>${t('Desglose del último tiro', 'Last shot breakdown')}</summary>${details}</details>`
    : '';
}
export function roundSummary(g: EngineSnapshot) {
  const r = g.run!;
  const pending = g.phase === 'round_end';
  const boss = r.round >= 20 || plan(r.round + 1).boss;
  const next = boss
    ? t(
        'Saltar jefe sin recompensa y practicar el siguiente acto',
        'Skip boss without reward and practise the next act',
      )
    : t('Siguiente ronda', 'Next round');
  return `<p>${board(g)}</p>${breakdown(g)}
 ${pending ? `<strong class="payout">+<span id="coins">${reward(r)}</span> ${t('monedas', 'coins')}</strong><small>3 + ${r.shotsLeft} + ${reward(r) - 3 - r.shotsLeft} ${t('de interés', 'interest')}</small>` : ''}
 ${boss ? `<p>${t('El jefe del acto aún no está disponible. Tu progreso se guarda aquí.', 'The act boss is not available yet. Progress is saved here.')}</p>` : ''}
 ${r.round < 19 ? button('next', next, true) : pending ? button('claim', t('Cobrar recompensa', 'Claim reward'), true) : ''}
 ${button('save', t('Guardar y salir', 'Save and exit'))}`;
}
