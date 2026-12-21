import type { MatchSession } from '../match-session';
import type { GameEngine, EngineSnapshot } from '../engine/game-engine';
import { playbackRate, sequence } from '../adapters/ignite/director';
import { EffectsBudget } from '../ignite/sdk/presentation';
import { club } from '../audio/club';
import { settings as s, reduced } from './settings';
import { byId, t } from './preferences';
import { foulText } from './scoreboard';
import { objective, ball } from './hud';

type Anchor = { x: number; y: number } | null;
type Theme = Parameters<typeof club.play>[0];
export function rewardFor(g: EngineSnapshot, session?: MatchSession): Theme | undefined {
  const last = g.last;
  if (!last) return;
  if (g.phase === 'game_over')
    return g.winner && session?.names
      ? session.controller(g.winner) === 'local'
        ? 'win'
        : 'lose'
      : g.winner === 'player'
        ? 'win'
        : g.winner || g.run
          ? 'lose'
          : 'draw';
  if (last.foul) return 'foul';
  if (g.sides[last.shooter].breakdown?.chaosClear) return 'clear';
  if (g.phase === 'round_end') return 'round';
  if (!session?.names && last.shooter === 'cpu') return;
  if (!g.run && g.style === 'classic' && g.turn !== last.shooter) return;
  if (last.pots.length >= 2) return 'combo';
  if (last.pots.length) return g.sides[last.shooter].breakdown?.total ? 'score' : 'pot';
}
export function presentation(
  engine: GameEngine,
  anchor: (id: number) => Anchor,
  burst: (id: number, clear: boolean, n: number) => void,
  session?: MatchSession,
) {
  let timeline: ReturnType<typeof sequence> | undefined;
  let budget = new EffectsBudget();
  const drops = new Map<number, number>();
  let shot = false,
    serial = 0,
    skip = false;
  const stage = byId('events');
  function cancel() {
    timeline?.cancel();
    timeline = undefined;
    if (engine.speed !== 1) engine.setTimeScale(1);
    stage.replaceChildren();
  }
  const reset = () => {
    cancel();
    drops.clear();
    shot = false;
    serial = 0;
    budget = new EffectsBudget();
  };
  function fx(parent: HTMLElement, cls: string, html: string, ms: number) {
    const item = document.createElement('div');
    item.className = cls;
    item.innerHTML = html;
    parent.append(item);
    const timer = setTimeout(() => item.remove(), ms + 160);
    item.onanimationend = (e) => {
      if (e.target === item) {
        clearTimeout(timer);
        item.remove();
      }
    };
    return item;
  }
  function announce(title: string, sub: string, tone: string) {
    stage.querySelector('.call')?.remove();
    const item = fx(stage, 'call ' + tone, `<b>${title}</b><small>${sub}</small>`, 1650);
    item.setAttribute('role', 'status');
  }
  function particles(parent: HTMLElement, clear: boolean) {
    if (!s.confetti || !s.particles || reduced()) return;
    const count = budget.allowance(s.level * (clear ? 18 : 12));
    if (!count) return;
    const rain = fx(parent, 'rain', '', 2700);
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('i');
      piece.style.left = ((i * 37) % 100) + '%';
      piece.style.setProperty('--delay', ((i * 71) % 480) + 'ms');
      piece.style.setProperty('--hue', String(clear ? i * 47 : 39 + (i % 3) * 7));
      rain.append(piece);
    }
  }
  engine.bus.on('game_loaded', reset);
  engine.bus.on('shot_started', () => {
    drops.clear();
    skip = false;
    shot = true;
    const pb = engine.currentPlayback!;
    const g = engine.snapshot()!;
    timeline = sequence(
      pb,
      g.style === 'classic' && !g.run ? (g.variant === 'eight' ? 8 : 9) : -1,
      ++serial,
    );
    club.clock.state = 'shot';
  });
  engine.bus.on('ball_potted', ({ ball, pocket }) => {
    if (drops.has(ball)) return;
    drops.set(ball, pocket);
    if (reduced() || skip || !s.flashes || budget.level > 1) return;
    const pos = anchor(pocket);
    if (pos) {
      const ring = fx(stage, 'ripple', '', 500);
      ring.style.left = pos.x + 'px';
      ring.style.top = pos.y + 'px';
    }
  });
  engine.bus.on('phase_changed', ({ from, to }) => {
    if (from !== 'evaluating' || !shot) return;
    shot = false;
    timeline = undefined;
    const g = engine.snapshot()!,
      last = g.last!;
    const b = g.sides[last.shooter].breakdown;
    const n = last.pots.length;
    const event = rewardFor(g, session);
    const cpu = !session?.names && g.turn === 'cpu';
    const target = objective(g);
    const group = g.rulesState.groups[g.turn];
    const turn = session?.names
      ? t('Turno de ', 'Turn · ') + session.names[g.turn].name
      : cpu
        ? t('Turno de la CPU', 'CPU turn')
        : t('Tu turno', 'Your turn');
    const note = g.ballInHand
      ? t('Bola en mano', 'Ball in hand')
      : target === 8
        ? t('A por la 8', 'Go for the 8')
        : group === 'solids'
          ? t('Lisas', 'Solids')
          : group
            ? t('Rayadas', 'Stripes')
            : '';
    const end = to === 'game_over' || to === 'round_end';
    const title =
      event === 'clear'
        ? 'Chaos Clear'
        : event === 'combo'
          ? n === 2
            ? t('Doble combo', 'Double combo')
            : n === 3
              ? t('Triple combo', 'Triple combo')
              : 'Combo ×' + n
          : event === 'foul'
            ? t('Falta', 'Foul')
            : event === 'pot' || event === 'score'
              ? t('¡Embocada!', 'Potted!')
              : turn;
    const award = !!event && ['pot', 'combo', 'clear', 'score'].includes(event);
    const detail = last.foul ? foulText(last.foul) : b?.total ? '+' + b.total + ' pts' : '';
    const theme = event ?? (cpu ? 'cpu' : g.ballInHand ? 'hand' : 'turn');
    club.clock.state =
      event === 'clear'
        ? 'clear'
        : event === 'win' || event === 'round'
          ? 'win'
          : event === 'lose'
            ? 'lose'
            : cpu
              ? 'thinking'
              : target === 8 || target === 9
                ? 'last'
                : b?.streak.after.k
                  ? 'streak'
                  : 'aim';
    club.play(theme, award ? Math.min(7, (b?.streak.after.k ?? 0) + Math.max(0, n - 2)) : 0);
    if (!end) announce(title, [detail, event ? turn : '', note].filter(Boolean).join(' · '), theme);
    else stage.replaceChildren();
    const dialog = byId('dialog');
    if (end)
      queueMicrotask(() => {
        if (!dialog.hasAttribute('open')) return;
        if (event === 'clear')
          dialog.insertAdjacentHTML('afterbegin', '<strong class="clear">Chaos Clear</strong>');
        if (event === 'clear' || event === 'win' || event === 'round')
          particles(dialog, event === 'clear');
      });
    if (!award || end) return;
    if (n >= 2 && s.particles && !reduced())
      burst(drops.get(last.pots[0]!) ?? 0, event === 'clear' && s.confetti, n);
    if (event === 'clear') particles(stage, true);
    if (b?.total && s.points) {
      const occupied = new Map<number, number>();
      for (const p of b.perBall) {
        const id = drops.get(p.ball);
        if (id === undefined) continue;
        const pos = anchor(id);
        if (!pos) continue;
        const lane = occupied.get(id) ?? 0;
        occupied.set(id, lane + 1);
        const item = fx(stage, 'points', ball(p.ball) + ' +' + Math.round(p.pointsAwarded), 1350);
        item.style.left = `clamp(64px,${pos.x}px,calc(100% - 64px))`;
        item.style.top = `clamp(165px,${pos.y}px,calc(100% - 116px))`;
        item.style.marginTop = lane * 34 * (pos.y > innerHeight / 2 ? -1 : 1) + 'px';
      }
    }
  });
  const sample = () =>
    engine.currentPlayback && !reduced()
      ? timeline?.sample(engine.currentPlayback.tick)
      : undefined;
  return {
    cancel,
    reset,
    sample,
    announce,
    skip: () => {
      skip = true;
      cancel();
    },
    step(dt: number) {
      const rate = playbackRate(sample());
      if (rate !== engine.speed) engine.setTimeScale(rate);
      return s.adaptive ? budget.sample(dt * 1000, 1000 / Math.min(s.fps || 60, 60)) : 0;
    },
  };
}
