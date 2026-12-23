import { byId, t, remember, button } from './preferences';
import { pageStore } from '../storage/page-store';

const toggles = {
  cinema: ['Cámara de embocaduras', 'Pot camera'],
  cpuCinema: ['Incluir a la CPU', 'Include CPU'],
  special: ['Solo combos y bola decisiva', 'Combos and game ball only'],
  slow: ['Cámara lenta', 'Slow motion'],
  baskets: ['Acumular en cestas desde Medio', 'Keep basket contents from Medium'],
  adaptive: ['Ajustar efectos al rendimiento', 'Adapt effects to frame rate'],
  depth: ['Enfoque de cine desde Alto', 'Cinema focus from High'],
  shadows: ['Sombras de alta resolución', 'High-resolution shadows'],
  reflections: ['Reflejos entre bolas desde Alto', 'Ball reflections from High'],
  particles: ['Partículas', 'Particles'],
  confetti: ['Confeti', 'Confetti'],
  points: ['Puntos flotantes', 'Floating points'],
  hud: ['Animar marcador', 'Animate scoreboard'],
  shake: ['Vibración de cámara', 'Camera shake'],
  flashes: ['Destellos suaves', 'Soft highlights'],
  reduce: ['Reducir movimiento', 'Reduce motion'],
  contrast: ['Alto contraste', 'High contrast'],
  musicOn: ['Música', 'Music'],
  dynamic: ['Música dinámica', 'Adaptive music'],
} as const;
const ranges = {
  duration: ['Duración', 'Duration', 60, 130, 100],
  intensity: ['Movimiento de cámara', 'Camera movement', 0, 100, 70],
  scale: ['Resolución interna', 'Render scale', 60, 100, 100],
  uiScale: ['Escala de interfaz', 'Interface scale', 90, 120, 100],
  strength: ['Intensidad musical', 'Music intensity', 0, 100, 75],
  master: ['General', 'Master', 0, 100, 75],
  music: ['Música', 'Music', 0, 100, 45],
  physics: ['Física', 'Physics', 0, 100, 85],
  effects: ['Efectos', 'Effects', 0, 100, 72],
  ui: ['Interfaz', 'Interface', 0, 100, 60],
  rewards: ['Recompensas', 'Rewards', 0, 100, 75],
  ambience: ['Ambiente', 'Ambience', 0, 100, 60],
} as const;
type Flag = keyof typeof toggles;
type Slider = keyof typeof ranges;
export type Settings = Record<Flag, boolean> &
  Record<Slider, number> & { level: number; fps: number };
export function normalize(raw: unknown, reduced = false) {
  const v = raw && typeof raw === 'object' ? (raw as Partial<Settings>) : {};
  const next = {} as Settings;
  for (const key of Object.keys(toggles) as Flag[]) {
    const val = v[key];
    next[key] =
      typeof val === 'boolean'
        ? val
        : key === 'reduce'
          ? reduced
          : !['cpuCinema', 'special', 'shake', 'contrast'].includes(key);
  }
  for (const key of Object.keys(ranges) as Slider[]) {
    const [, , min, max, initial] = ranges[key],
      val = v[key];
    next[key] =
      typeof val === 'number' && Number.isFinite(val)
        ? Math.max(min, Math.min(max, Math.round(val)))
        : initial;
  }
  next.level = [1, 2, 3, 4].includes(v.level!) ? v.level! : 3;
  next.fps = [30, 60, 120].includes(v.fps!) ? v.fps! : 0;
  return next;
}
const system =
  typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const prefers = () => system?.matches ?? false;
function load() {
  try {
    return normalize(JSON.parse(pageStore.get('pocket:experience') ?? '{}'), prefers());
  } catch {
    return normalize(null, prefers());
  }
}
export const settings = load();
/** Reads them again after the account brings others. */
export function reloadSettings() {
  Object.assign(settings, load());
  theme();
}
export const reduced = () => settings.reduce || prefers();
export function theme() {
  const root = byId('pocket');
  root.classList.toggle('still', reduced() || !settings.hud);
  root.classList.toggle('contrast', settings.contrast);
  root.style.setProperty('--zoom', String(settings.uiScale / 100));
}
export function controls(v = settings) {
  const check = (key: Flag) =>
    `<label>${t(toggles[key][0], toggles[key][1])}<input type="checkbox" data-flag="${key}" ${v[key] ? 'checked' : ''}></label>`;
  const range = (key: Slider) => {
    const [es, en, min, max] = ranges[key];
    return `<label>${t(es, en)}<input data-slide="${key}" type="range" min="${min}" max="${max}" value="${v[key]}"><output>${v[key]}%</output></label>`;
  };
  const section = (title: string, flags: Flag[], sliders: Slider[], extra = '') =>
    `<details class="prefs"><summary>${title}</summary>${extra}${flags.map(check).join('')}${sliders.map(range).join('')}</details>`;
  const select = (key: 'level' | 'fps', name: string, names: string[], values: number[]) =>
    `<label>${name}<select data-option="${key}">${values.map((n, i) => `<option value="${n}" ${n === v[key] ? 'selected' : ''}>${names[i]}</option>`).join('')}</select></label>`;
  return `<div id="options">${section(t('Cinematografía', 'Cinematography'), ['cinema', 'cpuCinema', 'special', 'slow'], ['intensity', 'duration'])}
 ${section(t('Accesibilidad', 'Accessibility'), ['reduce', 'contrast'], ['uiScale'])}
 ${section(t('Efectos', 'Effects'), ['particles', 'confetti', 'points', 'hud', 'shake', 'flashes'], [], select('level', t('Intensidad', 'Intensity'), [t('Baja', 'Low'), t('Media', 'Medium'), t('Alta', 'High'), t('Extrema', 'Extreme')], [1, 2, 3, 4]))}
 ${section(t('Gráficos', 'Graphics'), ['adaptive', 'depth', 'baskets', 'shadows', 'reflections'], ['scale'], select('fps', t('Límite FPS', 'FPS cap'), [t('Sin límite', 'Uncapped'), '30', '60', '120'], [0, 30, 60, 120]))}
 ${section(t('Sonido y música', 'Sound and music'), ['musicOn', 'dynamic'], ['strength', 'master', 'music', 'physics', 'effects', 'ui', 'rewards', 'ambience'])}
 ${button('resetPrefs', t('Restablecer ajustes', 'Reset settings'))}</div>`;
}
export function bindControls() {
  const root = byId('options');
  root.oninput = (e) => {
    const input = e.target as HTMLInputElement;
    if (input.type === 'range') input.nextElementSibling!.textContent = input.value + '%';
  };
  byId('resetPrefs').onclick = () => {
    root.outerHTML = controls(normalize({}, prefers()));
    bindControls();
  };
}
export function applySettings() {
  const raw: Record<string, number | boolean> = {};
  for (const input of byId('options').querySelectorAll<HTMLInputElement>('input,select')) {
    const { flag, slide, option } = input.dataset;
    if (flag) raw[flag] = input.checked;
    else raw[(slide ?? option)!] = Number(input.value);
  }
  Object.assign(settings, normalize(raw));
  theme();
  return remember('experience', JSON.stringify(settings));
}
