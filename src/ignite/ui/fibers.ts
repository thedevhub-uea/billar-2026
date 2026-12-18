import type { App } from '../app.ts';
import {
  fieldBytes,
  fiberModes,
  fiberViews,
  visualPreset,
  presets,
  textileConfig as s,
  validate,
  type FiberSettings,
  type Preset,
} from '../fiber-settings.ts';
import { playingArea } from '../view/coverage.ts';
import { icon } from './icons.ts';

const units = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 });
const abbreviated = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const short = (n: number) =>
  n >= 1e9
    ? abbreviated.format(n / 1e9) + ' mil M'
    : n >= 1e6
      ? abbreviated.format(n / 1e6) + ' M'
      : units.format(Math.round(n));
const hints = [
  'Las fibras y el fondo comparten el mismo campo de deformación.',
  'Verde indica cobertura planificada. El dorado identifica fragmentos de geometría real.',
  'El amarillo identifica zonas próximas a la densidad solicitada.',
  'Cada celda mide 12,7 × 12,7 mm. La distribución se interpola entre celdas.',
  'El naranja muestra la presión de contacto presente. Acércate con C para ver la huella.',
  'Las flechas señalan la inclinación local. El color codifica la dirección.',
  'El color de cada fibra codifica su orientación de reposo.',
  'El color codifica la tangente deformada de cada fibra.',
  'La intensidad aumenta con la compresión y el color varía con la inclinación.',
  'Naranja bajo carga y azul durante la recuperación. El brillo se atenúa con el tiempo.',
  'Azul indica baja densidad y naranja indica el máximo solicitado.',
];
export function viewsPanel() {
  return (
    '<label class="row">Vista textil<select data-key="textileView">' +
    fiberViews
      .map(
        (v, i) =>
          '<option value="' + i + '" ' + (i === s.view ? 'selected' : '') + '>' + v + '</option>',
      )
      .join('') +
    '</select></label><p class="legend">' +
    hints[s.view]! +
    '</p>'
  );
}
function estimate(d: FiberSettings, app: App) {
  const full = d.mode === 'Full Table Geometry';
  const area = playingArea * 1e6;
  let n = area * d.density;
  if (d.mode === 'Texture Only') n = 0;
  if (d.mode === 'Adaptive LOD')
    n = Math.min(n, Math.PI * d.region ** 2 * d.density + area * 0.055);
  if (d.mode === 'Dynamic Ball Zones')
    n = Math.min(
      n,
      (app.w.live.length + app.w.cloth.trail.size) * Math.PI * (d.zone * 1.25) ** 2 * d.density,
    );
  const mib = fieldBytes(d.resolution) / 1048576;
  return (
    '<div class="estimate"><span>' +
    (full ? 'Mesa' : 'Hasta') +
    ' ≈ <strong>' +
    short(n) +
    '</strong> fibras</span><span>Campo ≈ <strong>' +
    mib +
    ' MiB</strong></span></div><div class="cost">' +
    (n * d.segments > 200000000
      ? '<b>Segundos o minutos por imagen</b><br>'
      : n * d.segments > 12000000
        ? '<b>Muy exigente</b> · '
        : '') +
    '≈ ' +
    short(n * d.segments * 2) +
    ' triángulos antes del recorte</div>'
  );
}
export class FiberControls {
  draft: FiberSettings = { ...s };
  name: Preset = s.preset;
  tab = 0;
  dirty = false;
  open() {
    this.draft = { ...s };
    this.name = s.preset;
    this.dirty = false;
    this.tab = 0;
  }
  change(el: HTMLInputElement, commit: boolean, app: App) {
    const key = el.dataset.fiber!;
    if (el.tagName === 'SELECT' && !commit) return;
    if (key === 'preset') {
      this.name = el.value as Preset;
      if (this.name !== 'Custom') this.draft = visualPreset(this.name, this.draft);
    } else {
      const val =
        el.type === 'checkbox'
          ? el.checked
          : key === 'mode'
            ? el.value
            : el.value === ''
              ? NaN
              : +el.value;
      if (key === 'mode') {
        const d = this.draft;
        if (val === 'Full Table Geometry') {
          d.lod = false;
          d.unlimited = true;
          d.density = 1;
        }
        if (val === 'Dynamic Ball Zones') {
          d.lod = false;
          d.unlimited = true;
          d.density = 14;
        }
        if (val === 'Adaptive LOD') {
          d.lod = true;
          d.unlimited = true;
          d.density = 210;
        }
      }
      Object.assign(this.draft, { [key]: val });
      if (key !== 'density' || this.name !== 'Unrestricted') this.name = 'Custom';
    }
    this.dirty = true;
    if (el.type === 'number') {
      const select = document.querySelector<HTMLSelectElement>('[data-fiber=preset]')!;
      select.value = this.name;
      this.refresh(app);
    } else if (commit) app.ui.open('fibers');
  }
  apply(app: App) {
    try {
      app.configureFibers(this.draft, this.name);
      this.dirty = false;
      app.ui.close();
      app.ui.notice(
        this.draft.mode +
          ' · ' +
          this.name +
          (this.draft.mode === 'Texture Only'
            ? ''
            : ' · ' + units.format(this.draft.density) + ' fibras/mm²') +
          ' · F8 para Performance',
        3800,
      );
    } catch (e) {
      this.refresh(app, String(e));
    }
  }
  refresh(app: App, error = '') {
    const el = document.querySelector<HTMLElement>('#fiberEstimate');
    if (!el) return;
    try {
      validate(this.draft, app.view.renderer.capabilities.maxTextureSize);
    } catch (e) {
      error = (e as Error).message;
    }
    if (error) {
      el.textContent = error;
      el.classList.add('invalid');
    } else {
      el.innerHTML = estimate(this.draft, app);
      el.classList.remove('invalid');
    }
    const button = document.querySelector<HTMLButtonElement>('[data-command=weaveApply]')!;
    button.disabled = !!error;
    button.textContent = this.dirty ? 'Aplicar cambios' : 'Aplicar';
  }
  render(app: App) {
    const d = this.draft;
    const toggle = (label: string, key: keyof FiberSettings) =>
      '<label class="row">' +
      label +
      '<input data-fiber="' +
      key +
      '" type="checkbox" ' +
      (d[key] ? 'checked' : '') +
      '></label>';
    const num = (label: string, key: keyof FiberSettings, unit: string, step = 'any') =>
      '<label class="row">' +
      label +
      '<span class="number"><input data-fiber="' +
      key +
      '" type="number" step="' +
      step +
      '" value="' +
      d[key] +
      '"><span>' +
      unit +
      '</span></span></label>';
    const select = (
      label: string,
      key: keyof FiberSettings | 'preset',
      items: readonly (string | number)[],
      base?: number,
    ) => {
      const selected = key === 'preset' ? this.name : d[key];
      return (
        '<label class="row">' +
        label +
        '<select data-fiber="' +
        key +
        '">' +
        items
          .map((item, k) => {
            const v = base === undefined ? item : base + k;
            return (
              '<option value="' +
              v +
              '" ' +
              (v === selected ? 'selected' : '') +
              '>' +
              item +
              '</option>'
            );
          })
          .join('') +
        '</select></label>'
      );
    };
    const grades = ['Baja', 'Media', 'Alta'];
    const texture = d.mode === 'Texture Only';
    const full = d.mode === 'Full Table Geometry';
    const intro =
      select('Perfil textil', 'preset', presets) +
      (this.name === 'Magnified Interaction' ||
      d.magnification > 1.5 ||
      d.length > 600 ||
      d.thickness > 45
        ? '<p class="experimental">Experimental · Dimensiones y deformaciones amplificadas para inspección.</p>'
        : '');
    let body: string;
    if (this.tab === 0) {
      body = select('Modo', 'mode', fiberModes);
      if (texture)
        body +=
          '<p>Material del paño sin fibras individuales. La simulación se controla en su propia pestaña.</p>';
      else {
        body +=
          num('Densidad manual', 'density', 'f/mm²') +
          (full
            ? '<div class="density-options">' +
              [0.5, 1, 8, 64, 210]
                .map(
                  (n) =>
                    '<button aria-pressed="' +
                    (d.density === n) +
                    '" data-command="density-' +
                    n +
                    '">' +
                    units.format(n) +
                    '</button>',
                )
                .join('') +
              '</div><p class="compact">' +
              (d.lod || !d.unlimited
                ? 'La distancia puede reducir la geometría.'
                : 'Toda la mesa a densidad constante.') +
              '<br>Prueba 0,5 en vista general o 64 en macro. Usa C para seguir una bola o Alt + clic para acercarte al paño.</p>'
            : '') +
          toggle('LOD por distancia', 'lod') +
          toggle('Distancia ilimitada', 'unlimited') +
          (!d.unlimited ? num('Distancia máxima', 'distance', 'm') : '') +
          (d.lod ? num('Inicio del LOD', 'near', 'm') + num('Fin del LOD', 'far', 'm') : '') +
          (d.mode === 'Adaptive LOD' ? num('Radio de alta resolución', 'region', 'mm') : '') +
          (d.mode === 'Dynamic Ball Zones' ? num('Radio de cada bola', 'zone', 'mm') : '') +
          (full && !d.lod && d.unlimited
            ? ''
            : select('Suavidad de transición', 'transition', grades, 1)) +
          '<h3>Microgeometría</h3>' +
          num('Longitud nominal', 'length', 'µm') +
          num('Grosor nominal', 'thickness', 'µm') +
          num('Segmentos por fibra', 'segments', 'tramos', '1') +
          toggle('Microsombras', 'shadows') +
          select('Sombreado', 'shading', grades, 1) +
          select('Filtrado antialiasing', 'aa', ['Sin filtro', ...grades], 0) +
          toggle('Optimización automática', 'optimize') +
          '<p>Ajusta el trabajo por tanda según el tiempo de espera sin cambiar la densidad. El MSAA se controla en Configuración.</p>';
      }
    } else if (this.tab === 1) {
      body =
        toggle('Simulación dinámica', 'enabled') +
        toggle('Deformación persistente', 'persistent') +
        num('Rigidez', 'stiffness', '×') +
        num('Amortiguación', 'damping', '×') +
        num('Recuperación base', 'recovery', 's') +
        num('Radio de interacción', 'radius', 'mm') +
        num('Amplificación visual', 'magnification', '×') +
        select('Precisión', 'precision', grades, 1) +
        select('Resolución horizontal', 'resolution', [512, 1024, 2048, 4096]) +
        num('Frecuencia de muestreo', 'hz', 'Hz', '1') +
        '<p>La frecuencia está limitada por los pasos físicos. El contacto continuo barre la trayectoria entre muestras. La amplificación solo cambia el dibujo.</p>';
    } else {
      body =
        viewsPanel() +
        '<div id="fiberMetrics">' +
        app.meter
          .fiberValues()
          .map(([k, v]) => '<div class="metric">' + k + '<b>' + v + '</b></div>')
          .join('') +
        '</div><p>Datos de la configuración aplicada. ≈ indica estimación. Las instancias se cuentan antes del recorte por troneras y transición.</p><p>WebGL 2 · Textura máxima ' +
        app.view.renderer.capabilities.maxTextureSize +
        ' px<br>' +
        app.meter.name +
        '</p>';
    }
    return (
      '<div class="weave-tabs">' +
      ['Rendering', 'Simulación', 'Medidas']
        .map(
          (name, i) =>
            '<button data-command="weaveTab-' +
            i +
            '" aria-pressed="' +
            (i === this.tab) +
            '">' +
            name +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="weave-scroll">' +
      (this.tab === 2 ? '' : intro) +
      body +
      '</div>' +
      '<footer><div id="fiberEstimate"></div><div class="row"><button class="action" data-command="weaveSafe">Performance · F8</button><button class="action primary" data-command="weaveApply">Aplicar</button></div></footer>'
    );
  }
}
export const textileShortcut = () =>
  '<button class="option textileShortcut" data-command="fibers">' +
  icon('fibers') +
  '<span>Fiber Rendering<small>' +
  s.preset +
  ' · ' +
  s.mode +
  '</small></span>' +
  icon('down') +
  '</button>';
