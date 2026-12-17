import { jokers, tiers, type Tier } from '../../abilities/jokers';
import { icon } from '../../ignite/ui/icons';
import type { JokerTable } from './jokers';
import './jokers.css';

export const jokerIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="m12 7.5 1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z"/></svg>';

const chips = (n: number) => n + (n === 1 ? ' ficha' : ' fichas');

export function jokerPanel(table: JokerTable): string {
  const total = jokers
    .filter((j) => table.equipped.includes(j.id))
    .reduce((sum, j) => sum + j.price, 0);
  const groups = (Object.keys(tiers) as Tier[]).map((tier) => {
    const items = jokers
      .filter((j) => j.tier === tier)
      .map((j) => {
        const on = table.equipped.includes(j.id);
        return `<button class="option joker ${on ? 'active' : ''}" aria-pressed="${on}" data-command="joker-${j.id}" ${table.playing ? 'disabled' : ''}><span>${j.name}${j.rarity === 'legendary' ? ' <em>Legendario</em>' : ''}<small>${j.text}</small></span><b>${chips(j.price)}</b></button>`;
      })
      .join('');
    return `<h3>${tiers[tier].name}</h3><p class="jokerTier">${tiers[tier].text}</p>${items}`;
  });
  const action = table.playing
    ? '<button class="action" data-command="joker-stop">Terminar ronda</button>'
    : `<button class="action primary" data-command="joker-start">${icon('play')}Empezar ronda</button>`;
  return `<p>Equipa los que quieras y prueba una ronda de 7 bolas y 5 tiradas. Meter una bola da otro tiro.</p>
<div class="row">${action}</div><p>Equipados: ${table.equipped.length} · Valor: ${chips(total)}</p>${groups.join('')}`;
}

export interface HudResult {
  text: string;
}

/** Round status, between the playback and shot controls. */
export class JokerHud {
  private el = document.createElement('div');
  constructor(root: HTMLElement) {
    this.el.id = 'jokerHud';
    this.el.className = 'glass';
    this.el.setAttribute('role', 'status');
    root.append(this.el);
  }
  show(table: JokerTable, result?: HudResult) {
    const round = table.round!;
    const left = round.remaining.length;
    this.el.hidden = false;
    this.el.innerHTML =
      `<div><span>Tiradas <b>${round.shotsLeft}</b></span><span>Bolas <b>${left}</b></span><span>Fichas <b>${table.chips}</b></span></div>` +
      (result ? `<p>${result.text}</p>` : '') +
      (table.playing
        ? ''
        : '<button class="primary" data-command="joker-start">Nueva ronda</button>');
  }
  hide() {
    this.el.hidden = true;
  }
}
