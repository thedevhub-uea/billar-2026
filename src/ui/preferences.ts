export const profiles = ['Low', 'Medium', 'High', 'Ultra'] as const;
export type Profile = (typeof profiles)[number];
export function remember(key: string, value: string) {
  try {
    localStorage.setItem('pocket:' + key, value);
    return true;
  } catch {
    return false;
  }
}
export function preference<T extends string>(key: string, choices: readonly T[]): T {
  try {
    return choices.find((v) => v === localStorage.getItem('pocket:' + key)) ?? choices[0]!;
  } catch {
    return choices[0]!;
  }
}
export const t = (es: string, en: string) => (document.documentElement.lang === 'en' ? en : es);
export const button = (id: string, label: string, primary = false) =>
  `<button id="${id}" class="${primary ? 'primary' : ''}">${label}</button>`;
export function options(
  name: string,
  legend: string,
  keys: readonly string[],
  labels: readonly string[],
  selected: string,
) {
  return `<fieldset><legend>${legend}</legend><div class="choices">${keys.map((k, i) => `<label><input type="radio" name="${name}" value="${k}" ${k === selected ? 'checked' : ''}><span>${labels[i]}</span></label>`).join('')}</div></fieldset>`;
}
export const qualityOptions = (profile: Profile) =>
  options(
    'quality',
    t('Calidad gráfica', 'Graphics quality'),
    profiles,
    [t('Bajo', 'Low'), t('Medio', 'Medium'), t('Alto', 'High'), 'Ultra'],
    profile,
  );
export const byId = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
export const value = (key: string) =>
  document.querySelector<HTMLInputElement>(`input[name="${key}"]:checked`)!.value;
export const levelNames = () => [t('Fácil', 'Easy'), t('Normal', 'Normal'), t('Difícil', 'Hard')];
export const levels = ['easy', 'normal', 'hard'] as const;
export const styles = ['classic', 'chaos'] as const;
export const variants = ['eight', 'nine'] as const;

export const instructions = () =>
  t(
    'Toca el paño o haz clic para colocar la blanca y apuntar. Ajusta el ángulo con las flechas izquierda y derecha, y la potencia con arriba y abajo. Espacio dispara. Pulsa V para cambiar de vista y Esc para pausar.',
    'Tap or click the cloth to place the cue ball and aim. Use left and right for angle, up and down for power. Space shoots. Press V to change view and Esc to pause.',
  );
