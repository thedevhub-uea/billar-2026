import type { Session } from '@ignite/sdk/network';
type Table = {
  type: string;
  turn: number;
  placing: boolean;
  revision: number;
  over: boolean;
  scores: number[];
  winner: number | null;
  balls: { id: number; x: number; z: number; potted: boolean }[];
  accepted?: boolean;
  trail?: number[][];
};
export function duel(tr: (es: string, en: string) => string) {
  const panel = document.querySelector<HTMLElement>('#table')!;
  panel.hidden = false;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 570;
  const ctx = canvas.getContext('2d')!;
  const bar = document.createElement('div');
  bar.className = 'actions';
  panel.append(canvas, bar);
  const button = document.createElement('button');
  button.id = 'shoot';
  button.textContent = tr('Disparar', 'Shoot');
  let state: Table | undefined, session: Session | undefined;
  const range = (name: string, min: number, max: number, value: number) => {
    const label = document.createElement('label'),
      control = document.createElement('input');
    control.type = 'range';
    control.min = String(min);
    control.max = String(max);
    control.value = String(value);
    control.oninput = draw;
    label.append(name, control);
    bar.append(label);
    return control;
  };
  const angle = range(tr('Ángulo', 'Angle'), -180, 180, 0),
    power = range(tr('Potencia', 'Power'), 1, 100, 72),
    side = range(tr('Efecto', 'Spin'), -100, 100, 0),
    vertical = range(tr('Altura', 'Height'), -100, 100, 0);
  let cuePos = { x: -0.8, z: 0 };
  canvas.onpointerdown = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (((e.clientX - r.left) * 1080) / r.width - 540) / 400,
      z = (((e.clientY - r.top) * 570) / r.height - 285) / 400;
    if (state?.placing && x < -0.65) cuePos = { x, z };
    else {
      const c = cue();
      if (c) angle.value = String((Math.atan2(z - c.z, x - c.x) * 180) / Math.PI);
    }
    draw();
  };
  bar.append(button);
  button.disabled = true;
  button.onclick = () => {
    if (!state || !session) return;
    if (
      session.action({
        revision: state.revision,
        angle: (+angle.value * Math.PI) / 180,
        power: +power.value / 100,
        spin: { x: +side.value / 100, y: +vertical.value / 100 },
        ...(state.placing && { cuePos }),
      })
    ) {
      button.disabled = true;
      waiting = true;
    }
  };
  const cue = () => (state?.placing ? cuePos : state?.balls.find((b) => b.id === 0));
  let animation: number | undefined;
  function draw() {
    ctx.fillStyle = '#452e34';
    ctx.fillRect(0, 0, 1080, 570);
    ctx.fillStyle = '#0e7065';
    ctx.fillRect(32, 31, 1016, 508);
    function circle(x: number, y: number, r: number, color: string) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    }
    for (const x of [32, 540, 1048]) for (const y of [31, 539]) circle(x, y, 24, '#0e1626');
    if (!state) return;
    const c = cue(),
      a = (Number(angle.value) * Math.PI) / 180;
    if (c && !state.over && !animation) {
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = '#e7e7be';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(540 + c.x * 400, 285 + c.z * 400);
      ctx.lineTo(540 + c.x * 400 + Math.cos(a) * 295, 285 + c.z * 400 + Math.sin(a) * 295);
      ctx.stroke();
    }
    const row =
      animation === undefined
        ? undefined
        : state.trail?.[Math.floor((performance.now() - animation) * 0.03)];
    const balls: Table['balls'] = row ? [] : state.balls;
    if (row)
      for (let k = 0; k + 2 < row.length; k += 3)
        balls.push({ id: row[k]!, x: row[k + 1]! / 1000, z: row[k + 2]! / 1000, potted: false });
    for (const b of balls) {
      if (!row && b.id === 0 && state.placing) continue;
      if (b.potted) continue;
      const x = 540 + b.x * 400,
        y = 285 + b.z * 400;
      circle(
        x,
        y,
        11.43,
        [
          'white',
          '#ffca32',
          '#1254de',
          '#ce3927',
          '#8144bf',
          '#ff812c',
          '#107c49',
          '#a52148',
          '#0c1020',
          '#ffc23b',
        ][b.id]!,
      );
      if (b.id) {
        circle(x, y, 7, 'white');
        ctx.font = 'bold 12px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#14202f';
        ctx.fillText(String(b.id), x, y + 4);
      }
    }
    if (!row && state.placing) circle(540 + cuePos.x * 400, 285 + cuePos.z * 400, 11.43, 'white');
  }
  draw();
  let waiting = false;
  return {
    bind(s: Session) {
      session = s;
    },
    event(data: unknown) {
      const t = data as Table;
      if (t?.type !== 'table' || !Array.isArray(t.balls)) return;
      animation =
        t.accepted && t.trail?.length && !matchMedia('(prefers-reduced-motion: reduce)').matches
          ? performance.now()
          : undefined;
      state = t;
      waiting = false;
      cuePos = { x: -0.8, z: 0 };
      draw();
    },
    tick() {
      if (animation === undefined) return;
      if (performance.now() - animation >= ((state?.trail?.length ?? 0) * 1000) / 30)
        animation = undefined;
      draw();
    },
    disconnect() {
      session = undefined;
      animation = undefined;
      state = undefined;
      button.disabled = true;
      draw();
    },
    status() {
      if (!session || !state) return tr('Esperando mesa', 'Waiting for table');
      const ready = session.prediction?.entities.size === 2;
      button.disabled =
        animation !== undefined || waiting || !ready || state.over || session.seat !== state.turn;
      const label = state.over
        ? state.winner === null
          ? tr('Empate', 'Draw')
          : tr('Gana J', 'Winner P') + (state.winner + 1)
        : !ready
          ? tr('Abre otra pestaña para jugar', 'Open a second tab to play')
          : tr('Turno J', 'Turn P') + (state.turn + 1);
      return (
        tr('Eres J', 'You are P') +
        (session.seat + 1) +
        '  ·  ' +
        state.scores.join(' – ') +
        '  ·  ' +
        label +
        (state.accepted === false ? tr(' · Tiro inválido', ' · Invalid shot') : '')
      );
    },

    retry() {
      waiting = false;
    },
  };
}
