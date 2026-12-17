import { JokerRound, type ShotOutcome } from '../../abilities/joker-round';
import { jokerById } from '../../abilities/jokers';
import type { App } from '../../ignite/app';
import type { Extension } from '../../ignite/extension';
import type { Ball } from '../../ignite/sim/ball';
import { R, X, Z, random } from '../../ignite/sim/table';
import { titles } from '../../ignite/ui/panels';
import { JokerHud, jokerIcon, jokerPanel, type HudResult } from './joker-panel';

const ROUND_BALLS = 7;
/** Simulated seconds without movement before a shot counts as finished. */
const STILL = 0.2;
const HEAD = -X / 2;

/** IGNITE's generator, seeded with text. */
function seeded(seed: string) {
  let hash = 7;
  for (const c of seed) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0;
  const next = random(hash);
  // Similar seeds give similar first values.
  for (let i = 0; i < 4; i++) next();
  return next;
}
const resting = (b: Ball) => b.v.lengthSq() < 1e-6 && b.w.lengthSq() < 0.0025;
const onTable = (b: Ball) =>
  Math.abs(b.p.y - R) < 0.001 && Math.abs(b.p.x) <= X && Math.abs(b.p.z) <= Z;

/**
 * Sandbox rounds with jokers. JokerRound decides and this class moves the balls.
 * Without a round in progress the sandbox behaves exactly as before.
 */
export class JokerTable implements Extension {
  readonly id = 'jokers';
  readonly title = 'Comodines';
  readonly key = 'j';
  equipped: string[] = [];
  round?: JokerRound;
  chips = 0;
  private luck = 0;
  private seed = '';
  private shooting = false;
  private stillSince = -1;
  private hit: number[] = [];
  private dropped: number[] = [];
  private hud?: JokerHud;

  constructor(private app: App) {}

  /** Adds the panel and its button to the sandbox. */
  attach() {
    const { app } = this;
    titles[this.id] = this.title;
    app.extension = this;
    const tip = this.title + ' · ' + this.key.toUpperCase();
    app.ui.root
      .querySelector('#move')!
      .insertAdjacentHTML(
        'afterend',
        `<button id="${this.id}" data-tip="${tip}" aria-label="${tip}">${jokerIcon}</button>`,
      );
  }

  panel() {
    return jokerPanel(this);
  }

  get playing() {
    return this.round?.status === 'playing';
  }

  /** Handles panel commands. Returns true when the command needs nothing else. */
  command(name: string): boolean {
    if (name.startsWith('joker-')) {
      const id = name.slice(6);
      if (id === 'start') this.start();
      else if (id === 'stop') this.app.load(9);
      else if (!this.playing) {
        this.equipped = this.equipped.includes(id)
          ? this.equipped.filter((x) => x !== id)
          : [...this.equipped, id];
        this.refreshPanel(name);
      }
      return true;
    }
    // These would change the table behind the round's back.
    if (this.round && ['move', 'replay'].includes(name)) {
      this.app.ui.notice('No disponible durante una ronda con comodines.');
      return true;
    }
    return false;
  }

  start(seed = Math.random().toString(36).slice(2, 10)) {
    const { app } = this;
    app.load(9);
    app.manual();
    this.seed = seed;
    this.round = new JokerRound({
      random: seeded('round:' + seed),
      jokers: this.equipped,
      balls: ROUND_BALLS,
      luck: this.luck,
    });
    app.w.onContact = ({ kind, id, otherId }) => {
      if (!this.shooting) return;
      if (kind === 'drop') this.dropped.push(id);
      if (kind === 'ball' && otherId !== undefined && this.isCue(id) !== this.isCue(otherId))
        this.hit.push(this.isCue(id) ? otherId : id);
    };
    this.layOut();
    this.hud ??= new JokerHud(app.ui.root);
    this.hud.show(this);
    const copied = this.round.copied;
    app.ui.notice(
      copied
        ? 'Ronda de comodines · El Imitador copia ' + jokerById(copied).name + '.'
        : 'Ronda de comodines · Mete todas las bolas. La negra, la última.',
      4600,
    );
  }

  /** Any scene change ends the round. */
  beforeLoad() {
    if (!this.round) return;
    this.round = undefined;
    this.shooting = false;
    this.app.w.onContact = undefined;
    this.app.view.g.faces.value = this.app.w.balls.map((b) => b.id);
    this.hud?.hide();
  }

  beforeShot(): boolean {
    if (!this.round) return true;
    if (!this.playing || this.shooting) {
      this.app.ui.notice(
        this.playing ? 'Espera a que se detengan las bolas.' : 'Empieza otra ronda para tirar.',
      );
      return false;
    }
    this.shooting = true;
    this.stillSince = -1;
    this.hit = [];
    this.dropped = [];
    return true;
  }

  update() {
    if (!this.shooting || !this.round) return;
    const { w } = this.app;
    // Balls already in a pocket net do not delay the next shot.
    if (w.stroke || w.live.some((b) => b.bag < 0 && !resting(b))) {
      this.stillSince = -1;
      return;
    }
    if (this.stillSince < 0) this.stillSince = w.time;
    if (w.time - this.stillSince < STILL) return;
    this.shooting = false;
    this.finishShot(this.round);
  }

  private isCue(id: number) {
    return id === 0 || id === this.round?.twinSlot;
  }

  private finishShot(round: JokerRound) {
    const { w, view } = this.app;
    const fallen = w.live.filter((b) => b.bag < 0 && !onTable(b)).map((b) => b.id);
    const out = round.endShot({
      hit: this.hit,
      potted: this.dropped.filter((id) => !this.isCue(id)),
      offTable: fallen.filter((id) => !this.isCue(id)),
      scratch: [...this.dropped, ...fallen].some((id) => this.isCue(id)),
    });
    this.chips += out.chips;
    this.luck = round.luck;
    if (out.savedBy) this.equipped = this.equipped.filter((id) => id !== out.savedBy);
    for (const id of fallen)
      if (!this.isCue(id) && !round.balls.has(id)) w.balls[id]!.active = false;
    for (const slot of out.respot) this.spot(slot, X / 2, 0);
    for (const { slot, from } of out.spawned) {
      const { x, z } = w.balls[from]!.p;
      this.spot(slot, x, z);
    }
    if (round.status === 'playing')
      for (const b of w.balls)
        if (this.isCue(b.id) && (b.bag >= 0 || !onTable(b))) this.spot(b.id, HEAD, 0);
    this.paint();
    view.post.cancel();
    this.hud?.show(this, this.describe(out));
    this.app.ui.sync();
  }

  private layOut() {
    const { w, shot } = this.app,
      round = this.round!;
    w.reset();
    // The same seed always gives the same table.
    const next = seeded('table:' + this.seed);
    w.place(0, HEAD, 0);
    if (round.twinSlot !== null) {
      this.spot(round.twinSlot, HEAD, 4 * R);
      w.twin = w.balls[round.twinSlot]!;
    }
    for (const slot of round.balls.keys())
      this.spot(slot, -0.25 + next() * (X + 0.1), (next() - 0.5) * 2 * (Z - 5 * R));
    shot.angle = 0;
    this.paint();
  }

  /** Places a ball on the nearest free spot, searching in growing rings. */
  private spot(id: number, x: number, z: number) {
    const { w } = this.app;
    for (let ring = 0; ring < 60; ring++) {
      const radius = ring * R * 0.75,
        steps = ring ? 8 + ring * 2 : 1;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * 2 * Math.PI;
        if (w.place(id, x + radius * Math.cos(a), z + radius * Math.sin(a))) return;
      }
    }
  }

  /** Copies numbers and physics from the round to the table. */
  private paint() {
    const { w, view } = this.app,
      round = this.round!;
    for (const b of w.balls) {
      const { bounce, glide } = round.physics(b.id);
      b.bounce = bounce;
      b.glide = glide;
      view.g.faces.value[b.id] = this.isCue(b.id) ? 0 : (round.balls.get(b.id)?.number ?? b.id);
    }
  }

  private describe(out: ShotOutcome): HudResult {
    const extra = out.chips ? ' +' + out.chips + (out.chips === 1 ? ' ficha.' : ' fichas.') : '';
    if (out.savedBy)
      return { text: jokerById(out.savedBy).name + ' te salva. Ronda superada.' + extra };
    if (out.status === 'won')
      return { text: (out.lucky ? '¡Golpe de Suerte! ' : '') + 'Ronda superada.' + extra };
    if (out.status === 'lost') return { text: 'Ronda perdida.' + extra };
    const foul = {
      scratch: 'Falta: ha caído una blanca.',
      off_table: 'Falta: bola fuera de la mesa.',
      early_eight: 'Falta: la negra va la última.',
    };
    const main = out.foul ? foul[out.foul] : out.extraShot ? 'Vuelves a tirar.' : 'Tirada gastada.';
    const changes = [
      out.spawned.length && 'Copias: ' + out.spawned.length + '.',
      out.transformed.length && 'Transformadas: ' + out.transformed.length + '.',
    ].filter(Boolean);
    return { text: [main, ...changes].join(' ') + extra };
  }

  private refreshPanel(command: string) {
    const { ui } = this.app;
    if (ui.opened !== 'jokers') return;
    ui.open('jokers');
    ui.popup
      .querySelector<HTMLButtonElement>('[data-command="' + command + '"]')
      ?.focus({ preventScroll: true });
  }
}
