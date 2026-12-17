import { inventory, type Model } from '../equipment.ts';
import { previews } from './previews.ts';
import { config, quality, views, type Quality } from '../config.ts';
import { textileShortcut, viewsPanel } from './fibers.ts';
import { macroTargets, modes } from '../view/camera.ts';
import { scenarios } from '../sim/scenarios.ts';
import { palette } from '../view/uniforms.ts';
import { icon, logo } from './icons.ts';
import type { App } from '../app.ts';
const sep = '<i class="sep"></i>',
  arrow = icon('down').replace('svg ', 'svg class="arrow" ');
const button = (id: string, label: string, img = id) =>
  '<button id="' +
  id +
  '" data-tip="' +
  label +
  '" aria-label="' +
  label +
  '">' +
  icon(img) +
  '</button>';
const selector = (id: string, img: string) =>
  '<button id="' + id + '">' + icon(img) + '<span></span>' + arrow + '</button>';
export const ui = `
<div class="brand">${logo}Pocket Chaos</div>
<nav class="selectors glass">${selector('scenes', 'scene')}${sep}${selector('cameras', 'camera')}</nav>
<div class="tools glass">${button('equipment', 'Equipment', 'cue')}${button('volume', 'Sonido')}${button('settings', 'Configuración')}${button('full', 'Pantalla completa · F')}${button('help', 'Controles · ?')}</div>
<nav class="rail glass">${button('aim', 'Ajustar tiro · T')}${button('move', 'Colocar bolas · M')}${sep}${button('fibers', 'Fiber Rendering · B')}${button('photo', 'Fotografía · P')}${button('stats', 'Diagnóstico · D')}</nav>
<div class="time glass">${button('pause', 'Pausa · Espacio')}${button('step', 'Avanzar 1/60 s · .')}${selector('rate', 'down').replace(icon('down'), '')}${sep}${button('replay', 'Repetir tiro')}${button('reset', 'Reiniciar escena · R')}</div>
<div class="strike glass"><div class="spin" tabindex="0" role="group" aria-label="Punto de impacto" data-tip="Efecto · Doble clic para centrar"><i></i></div>
<label class="power">Potencia<span></span><input id="power" type="range" min="1" max="100" step="1"></label>
<button id="fire" aria-label="Tirar" data-tip="Tirar · Intro">${icon('cue')}Tirar</button></div>
<div id="playback" hidden></div><button id="abortFiber" data-command="weaveSafe" hidden>Performance · F8</button><div class="panel" hidden></div><div id="notice" role="status" hidden></div><div id="tip" hidden></div>`;
export const rates = [1, 0.5, 0.1, 0.01];
export const speed = (v: number) => String(v).replace('.', ',') + '×';
export const titles: Record<string, string> = {
  equipment: 'Equipment',
  scenes: 'Escenarios',
  cameras: 'Cámara',
  help: 'Controles',
  rate: 'Velocidad',
  photo: 'Fotografía',
  volume: 'Sonido',
  settings: 'Configuración',
  fibers: 'Fiber Rendering & Simulation',
  aim: 'Preparar tiro',
  move: 'Colocar bolas',
  stats: 'Diagnóstico',
};
const opt = (name: string, text: string, active: boolean, hint = '') =>
  '<button class="option ' +
  (active ? 'active' : '') +
  '" data-command="' +
  name +
  '"><span>' +
  text +
  (hint ? '<small>' + hint + '</small>' : '') +
  '</span>' +
  (active ? icon('check') : '') +
  '</button>';
const action = (name: string, text: string, img = '', main = false) =>
  '<button class="action ' +
  (main ? 'primary' : '') +
  '" data-command="' +
  name +
  '">' +
  (img ? icon(img) : '') +
  text +
  '</button>';
const row = (...values: string[]) => '<div class="row">' + values.join('') + '</div>';
const toggle = (label: string, key: keyof typeof config) =>
  '<label class="row">' +
  label +
  '<input type="checkbox" data-key="' +
  key +
  '" ' +
  (config[key] ? 'checked' : '') +
  '></label>';
const range = (
  label: string,
  key: string,
  v: number,
  min: number,
  max: number,
  step: number,
  unit = '',
) =>
  '<label class="row">' +
  label +
  '<output>' +
  v +
  unit +
  '</output><input type="range" data-key="' +
  key +
  '" data-unit="' +
  unit +
  '" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '" value="' +
  v +
  '"></label>';
const select = (
  label: string,
  key: string,
  value: string | number,
  items: readonly (string | number)[],
  byIndex = false,
) =>
  '<label class="row">' +
  label +
  '<select data-key="' +
  key +
  '">' +
  items
    .map(
      (item, i) =>
        '<option value="' +
        (byIndex ? i : item) +
        '" ' +
        (value === (byIndex ? i : item) ? 'selected' : '') +
        '>' +
        item +
        '</option>',
    )
    .join('') +
  '</select></label>';
const controls = [
  ['Girar cámara', 'Arrastrar'],
  ['Acercar o alejar', 'Rueda'],
  ['Desplazar', 'Mayús + arrastrar'],
  ['Apuntar', 'Clic en el paño'],
  ['Apuntar con precisión', '← → · Mayús'],
  ['Tirar', 'Intro'],
  ['Potencia', '↑ ↓'],
  ['Ajustar efecto', 'Arrastrar la blanca del panel'],
  ['Colocar bolas', 'M · arrastrar'],
  ['Pausar · paso', 'Espacio · .'],
  ['Cámaras', '1 a 6'],
  ['Vista cenital (2D)', '6 · V'],
  ['Tirar en 2D', 'Mover para apuntar · mantener y soltar clic'],
  ['Tirar en 2D (táctil)', 'Tocar para apuntar · mantener y soltar'],
  ['Fijar dirección en 2D', 'Clic corto'],
  ['Seguir el contacto', 'C'],
  ['Inspeccionar paño', 'Alt + clic'],
  ['Fiber Rendering', 'B'],
  ['Perfil seguro', 'F8'],
  ['Vuelo libre', 'WASD · Q E'],
  ['Ocultar interfaz', 'H'],
  ['Fotografía', 'P'],
  ['Reiniciar escena', 'R'],
  ['Volver', 'Esc'],
];
const profileKeys = Object.keys(quality) as (keyof typeof quality)[];
export const qualityFields = Object.keys(quality.High) as (keyof Quality)[];
export function panel(id: string, app: App) {
  if (id === 'equipment')
    return (
      (['table', 'cue'] as const)
        .map((kind) => {
          const title = kind === 'table' ? 'Table Model' : 'Cue Model';
          return (
            `<fieldset><legend>${title}</legend>` +
            (Object.keys(inventory[kind]) as Model[])
              .map((id) => {
                const item = inventory[kind][id],
                  active = app.view.gear[kind] === id;
                const preview = previews[kind + id]!;
                return `<button class="option ${active ? 'active' : ''}" aria-pressed="${active}" data-command="equip-${kind}-${id}">${preview ? '<img alt="" src="' + preview + '">' : ''}<span>${item.name}<small>${item.description}</small></span>${active ? icon('check') : ''}</button>`;
              })
              .join('') +
            '</fieldset>'
          );
        })
        .join('') +
      '<div class="targets">' +
      action('inspect-grip', 'Empuñadura') +
      action('inspect-cue', 'Taco entero') +
      (app.view.gear.table === 'vintage'
        ? action('inspect-tape', 'Reparación') + action('inspect-wear', 'Desgaste')
        : action('inspect-inlay', 'Rombo') + action('inspect-pocket', 'Tronera')) +
      '</div>' +
      action('equip-reset', 'Restaurar originales', 'reset')
    );

  const { w, view, shot, meter, director } = app,
    { rig, post } = view;
  const subject = select(
    'Bola',
    'subject',
    rig.subject,
    w.live.map((b) => b.id),
  );
  const focus = range('Distancia focal', 'focal', config.focal, 18, 135, 1, ' mm');
  switch (id) {
    case 'scenes':
      return scenarios
        .map(([label, info], i) => opt('scene-' + i, label!, director.index === i, info))
        .join('');
    case 'rate':
      return rates.map((v, i) => opt('speed-' + i, speed(v), v === config.rate)).join('');
    case 'cameras':
      return (
        (rig.mode !== 3 ? action('macro-6', 'Seguir el contacto · C', 'eye') : '') +
        modes.map((label, i) => opt('camera-' + i, label, i === rig.mode)).join('') +
        (rig.mode === 3
          ? subject +
            row(action('macro-6', 'Seguir el contacto · C', 'eye', true)) +
            (rig.contactFollow
              ? range('Distancia', 'working', +(rig.radius * 1000).toFixed(1), 3, 85, 0.5, ' mm') +
                range(
                  'Ángulo',
                  'tilt',
                  +((rig.pitch * 180) / Math.PI).toFixed(1),
                  1,
                  60,
                  0.5,
                  '°',
                ) +
                range('Luz de inspección', 'contactEV', rig.contactEV, -2, 3, 0.1, ' EV') +
                range('Antes / después', 'offset', rig.offset, -20, 20, 0.25, ' mm') +
                row(action('detach', 'Fijar aquí'), action('speed-3', '0,01×')) +
                '<p>Arrastra para girar. El ángulo se limita al acercarte para evitar entrar en la bola.</p>'
              : '') +
            '<div class="targets">' +
            macroTargets
              .slice(0, 6)
              .map((s, i) => action('macro-' + i, s))
              .join('') +
            '</div>'
          : rig.mode === 2
            ? subject
            : rig.mode === 4
              ? '<p>WASD para volar. Q y E para bajar y subir. Mantén Mayús para acelerar.</p>'
              : '') +
        focus
      );
    case 'help':
      return [
        ...controls,
        ...(app.extension ? [[app.extension.title, app.extension.key.toUpperCase()]] : []),
      ]
        .map(([label, key]) => '<div class="helpRow">' + label + '<kbd>' + key + '</kbd></div>')
        .join('');
    case 'volume':
      return (
        toggle('Silenciar', 'muted') +
        range('Volumen', 'volume', Math.round(config.volume * 100), 0, 100, 1, ' %') +
        '<p>Audio posicional sintetizado en tiempo real.</p>'
      );
    case 'aim':
      return (
        '<p>Haz clic sobre el paño para apuntar. Arrastra el punto rojo de la blanca para aplicar efecto.</p>' +
        toggle('Guía geométrica sin efecto', 'guide') +
        range(
          'Dirección',
          'angle',
          +((shot.angle * 180) / Math.PI).toFixed(2),
          -180,
          180,
          0.01,
          '°',
        ) +
        range('Elevación', 'elevation', shot.elevation, 0, 72, 0.5, '°') +
        range('Efecto lateral', 'side', Math.round(shot.side * 100), -52, 52, 1, ' %') +
        range('Altura de golpe', 'vertical', Math.round(shot.vertical * 100), -52, 52, 1, ' %') +
        row(
          action('center', 'Centrar'),
          action('applyChalk', 'Tiza · ' + Math.round(shot.chalk * 100) + ' %', 'chalk'),
        )
      );
    case 'move':
      return (
        '<p>Arrastra una bola o elige su número y pulsa sobre el paño. Puedes recuperar bolas de las cestas.</p><div class="grid">' +
        w.balls
          .map(
            (b) =>
              '<button data-command="ball-' +
              b.id +
              '" class="' +
              (app.selected === b.id ? 'active' : '') +
              '" style="background:' +
              (b.id > 8
                ? 'linear-gradient(#fff4d8 22%,' + palette[b.id - 8]! + ' 22% 78%,#fff4d8 78%)'
                : palette[b.id]!) +
              ';color:' +
              (b.id === 0 ? '#181715' : 'white') +
              '">' +
              b.id +
              '</button>',
          )
          .join('') +
        '</div>' +
        row(action('rack', 'Triángulo'), action('done', 'Listo', 'check', true))
      );
    case 'photo':
      return (
        focus +
        range('Exposición', 'exposure', config.exposure, -3, 3, 0.1, ' EV') +
        toggle('Profundidad de campo', 'dof') +
        range('Apertura · f/', 'aperture', config.aperture, 1.4, 32, 0.1) +
        toggle('Enfoque automático', 'auto') +
        range('Enfoque', 'focus', +config.focus.toFixed(3), 0.001, 6, 0.001, ' m') +
        range('Desenfoque de movimiento', 'blur', config.blur, 0, 0.8, 0.05) +
        row(action('hide', 'Ocultar · H', 'eye'), action('save', 'Guardar', 'download')) +
        row(action('accum', 'Acumular 48 muestras', undefined, true)) +
        '<p>La acumulación pausa la escena. Mueve la cámara para volver a la vista interactiva.</p>'
      );
    case 'fibers':
      return app.ui.fiberControls.render(app);
    case 'settings':
      return (
        textileShortcut() +
        select('Calidad', 'profile', config.profile, [...profileKeys, 'Custom']) +
        toggle('Resolución adaptativa (60 FPS)', 'adaptive') +
        range('Escala de render', 'scale', config.scale, 0.5, 2.5, 0.05, '×') +
        select('Antialiasing MSAA', 'aa', config.aa, [0, 2, 4]) +
        select('Sombras', 'shadow', config.shadow, [512, 1024, 2048, 4096]) +
        select(
          'Reflejos',
          'reflection',
          config.reflection,
          ['Apagados', 'Estudio', 'Dinámicos'],
          true,
        ) +
        range('Segmentos por esfera', 'detail', config.detail, 32, 256, 8) +
        range('Densidad de tiza', 'particles', config.particles, 0, 200, 5, ' %') +
        select('Simulación', 'hz', config.hz, [480, 600, 720, 960, 1440]) +
        range('Iteraciones de contacto', 'iterations', config.iterations, 2, 16, 1) +
        toggle('Sombras de contacto', 'contact') +
        toggle('Mostrar deformación', 'showTracks') +
        toggle('Iluminación indirecta', 'studio') +
        '<p>' +
        post.target.width +
        ' × ' +
        post.target.height +
        ' px · ' +
        post.target.samples +
        '× MSAA</p>' +
        post.warnings.map((x) => '<p>' + x + '</p>').join('')
      );
    case 'stats':
      return (
        select('Vista', 'view', config.view, views, true) +
        viewsPanel() +
        toggle('Mostrar deformación', 'showTracks') +
        subject +
        '<div id="metrics"></div><p>' +
        meter.name +
        '<br>Rasterización PBR · reflejos analíticos · paño instanciado. Memoria aproximada sin texturas auxiliares ni geometría.</p>'
      );
    default:
      return app.extension?.id === id ? app.extension.panel() : '';
  }
}
