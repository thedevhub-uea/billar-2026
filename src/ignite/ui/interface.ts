import { palette } from '../view/uniforms.ts';
import { defaults } from '../equipment.ts';
import { config, quality, type Quality } from '../config.ts';
import { FiberControls } from './fibers.ts';
import { textileConfig } from '../fiber-settings.ts';
import { scenarios } from '../sim/scenarios.ts';
import { modes } from '../view/camera.ts';
import type { App } from '../app.ts';
import { icon } from './icons.ts';
import { ui, panel, titles, qualityFields, rates, speed } from './panels.ts';
import './style.css';

export const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const set = (key: string, value: string) => {
  const el = $(key);
  if (el.textContent !== value) el.textContent = value;
};
function gradient(el: HTMLInputElement) {
  el.style.setProperty(
    '--progress',
    (100 * (+el.value - Number(el.min))) / (+el.max - Number(el.min)) + '%',
  );
}
export class UI {
  fiberControls = new FiberControls();
  opened = '';
  root = $('#ui');
  popup: HTMLElement;
  timer = 0;
  tipTimer = 0;
  constructor(public app: App) {
    this.root.innerHTML = ui;
    this.popup = $('.panel');
    this.root.addEventListener('click', (e) => {
      const button = (e.target as Element).closest('button');
      if (button) this.action(button.dataset.command || button.id);
    });
    this.root.addEventListener('input', (e) => this.change(e.target as HTMLInputElement, false));
    this.root.addEventListener('change', (e) => this.change(e.target as HTMLInputElement, true));
    this.root.addEventListener('pointerover', (e) => {
      const el = (e.target as Element).closest<HTMLElement>('[data-tip]');
      if (!el || e.pointerType !== 'mouse') return;
      clearTimeout(this.tipTimer);
      this.tipTimer = window.setTimeout(() => {
        const tip = $('#tip'),
          r = el.getBoundingClientRect();
        tip.textContent = el.dataset.tip || '';
        tip.hidden = false;
        tip.style.top = (r.y > innerHeight * 0.72 ? r.top - 37 : r.bottom + 9) + 'px';
        tip.style.left =
          Math.max(
            10,
            Math.min(innerWidth - tip.offsetWidth - 12, r.x + r.width / 2 - tip.offsetWidth / 2),
          ) + 'px';
      }, 480);
    });
    const clear = () => {
      clearTimeout(this.tipTimer);
      $('#tip').hidden = true;
    };
    this.root.addEventListener('pointerout', clear);
    this.root.addEventListener('pointerdown', clear);
    addEventListener('resize', clear);
  }
  close() {
    if (this.opened) $('#' + this.opened)?.setAttribute('aria-expanded', 'false');
    this.opened = '';
    this.popup.hidden = true;
    this.app.moving = false;
    document.body.classList.remove('place');
  }
  open(id: string) {
    if ($('#notice').textContent?.startsWith('Contacto ·')) $('#notice').hidden = true;
    const scroll = this.opened === id ? this.popup.scrollTop : 0;
    const fiberScroll =
      this.opened === id ? (this.popup.querySelector('.weave-scroll')?.scrollTop ?? 0) : 0;
    if (id === 'fibers' && this.opened !== id) this.fiberControls.open();
    this.close();
    this.opened = id;
    $('#' + id).setAttribute('aria-expanded', 'true');
    this.app.moving = id === 'move';
    document.body.classList.toggle('place', this.app.moving);
    this.popup.className =
      'panel ' +
      id +
      ' ' +
      (['move', 'aim', 'photo', 'stats', this.app.extension?.id].includes(id)
        ? 'railPanel'
        : ['volume', 'help', 'settings', 'fibers', 'equipment'].includes(id)
          ? 'right'
          : '');
    this.popup.innerHTML =
      '<h2>' +
      titles[id]! +
      '<button id="close" aria-label="Cerrar">' +
      icon('close') +
      '</button></h2>' +
      panel(id, this.app);
    if (id === 'move') {
      this.popup
        .querySelectorAll<HTMLButtonElement>('[data-command^="ball-"]')
        .forEach((button) => {
          const n = Number(button.dataset.command!.slice(5));
          const color = palette[n > 8 ? n - 8 : n]!;
          button.style.background =
            n > 8 ? 'linear-gradient(#fff4d8 22%,' + color + ' 22% 78%,#fff4d8 78%)' : color;
          button.style.color = n === 0 ? '#181715' : 'white';
        });
    }
    this.popup.hidden = false;
    this.popup.scrollTop = scroll;
    if (id === 'fibers') {
      this.fiberControls.refresh(this.app);
      $('.weave-scroll').scrollTop = fiberScroll;
    }
    this.popup.querySelectorAll<HTMLInputElement>('input[type=range]').forEach(gradient);
    this.status();
  }
  notice(text: string, duration = 2700) {
    set('#notice', text);
    $('#notice').hidden = false;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => ($('#notice').hidden = true), duration);
  }
  sync() {
    const { view, shot, director } = this.app;
    set('#scenes span', scenarios[director.index]![0]!);
    set('#cameras span', modes[view.rig.mode]!);
    set('#rate span', speed(config.rate));
    $('#pause').innerHTML = icon(config.paused ? 'play' : 'pause');
    $('#pause').dataset.tip = config.paused ? 'Reanudar · Espacio' : 'Pausa · Espacio';
    $('#volume').innerHTML = icon(config.muted ? 'mute' : 'volume');
    const power = $<HTMLInputElement>('#power');
    power.value = String(Math.round(shot.power * 100));
    gradient(power);
    set('.power span', power.value + ' %');
    const spin = $('.spin i');
    spin.style.left = 50 + shot.side * 71 + '%';
    spin.style.top = 50 - shot.vertical * 71 + '%';
    this.status();
  }
  status() {
    const { view, director, meter } = this.app;
    if (this.opened === 'stats')
      $('#metrics').innerHTML = meter
        .values()
        .map(([k, v]) => '<div class="metric">' + k + '<b>' + v + '</b></div>')
        .join('');
    if (this.opened === 'fibers' && this.fiberControls.tab === 2)
      $('#fiberMetrics').innerHTML = meter
        .fiberValues()
        .map(([k, v]) => '<div class="metric">' + k + '<b>' + v + '</b></div>')
        .join('');
    const wasReady = $('#fire').getAttribute('aria-disabled') === 'false';
    const ready = this.app.w.canShoot();
    if (ready !== wasReady || !$('#fire').hasAttribute('aria-disabled'))
      $('#fire').setAttribute('aria-disabled', String(!ready));
    const p = $('#playback');
    const busy = view.post.pending;
    const stroke = this.app.w.stroke;
    const winding = stroke && stroke.hit > stroke.elapsed && !config.paused && config.rate <= 0.1;
    const heavy = busy && view.fibers.stats.submitted > 3 * view.fibers.budget;
    $('#abortFiber').hidden = !heavy;
    const text = heavy
      ? 'Fibras · ' +
        ((100 * view.fibers.stats.drawn) / Math.max(1, view.fibers.stats.submitted)).toFixed(1) +
        ' %'
      : view.post.accum
        ? 'Fotografía · ' + view.post.count + ' / ' + view.post.max
        : winding
          ? 'Hasta el golpe · ' +
            ((stroke.hit - stroke.elapsed) * 1000).toFixed(0) +
            ' ms simulados'
          : config.paused
            ? 'En pausa'
            : director.index === 5 && director.scripted
              ? ['Retroceso', 'Avance', 'Efecto lateral'][director.stage]!
              : '';
    p.hidden = !text;
    p.textContent = text;
    if (config.paused !== !!$('#pause svg[fill="none"] path[fill]')) {
      $('#pause').innerHTML = icon(config.paused ? 'play' : 'pause');
    }
    $('#pause').setAttribute('aria-label', config.paused ? 'Reanudar' : 'Pausa');
    $('#pause').dataset.tip = config.paused ? 'Reanudar · Espacio' : 'Pausa · Espacio';
  }
  action(command: string) {
    const app = this.app,
      { view, w, director, shot } = app,
      r = view.rig;
    if (app.extension?.command(command)) return;
    if (command.startsWith('equip-')) {
      const [, kind, id] = command.split('-');
      if (!view.equip(kind === 'reset' ? defaults : { ...view.gear, [kind!]: id }))
        this.notice('El navegador no permite guardar preferencias.');
      this.open('equipment');
      this.popup
        .querySelector<HTMLButtonElement>('[data-command="' + command + '"]')
        ?.focus({ preventScroll: true });
      return;
    }
    if (titles[command]!) {
      if (this.opened === command) this.close();
      else this.open(command);
      return;
    }
    const [key, index] = command.split('-'),
      i = Number(index);
    switch (key) {
      case 'inspect': {
        const cue = index === 'grip' || index === 'cue';
        if (cue && !view.stick.visible) {
          this.notice('El taco se muestra con la blanca en reposo.');
          return;
        }
        app.takeCamera();
        const subject = {
          grip: [0, 0, 0, 0.202, 0.24],
          cue: [0, 0, 0, 2.1, 0.82],
          tape: [1.036, 0, 0.347, 0.36, 0.83],
          wear: [-0.349, 0, -0.306, 0.292, 0.85],
          inlay: [-0.625, 0.044, 0.734, 0.11, 0.73],
          pocket: [1.32, 0.043, 0.685, 0.423, 1.04],
        }[index!]!;
        const [x, y, z, dist, pitch] = subject;
        const target = r.target.clone().set(x!, y!, z!);
        if (cue)
          target
            .copy(view.stick.position)
            .addScaledVector(view.g.shaft.value, index === 'grip' ? 1.063 : 0.735);
        r.inspect(target);
        r.yaw = cue ? -shot.angle : 0.21;
        r.pitch = pitch!;
        r.radius = dist! * Math.max(1, 1.52 / r.camera.aspect);
        config.focal = 48;
        r.updateProjection();
        this.close();
        break;
      }
      case 'density': {
        const input = $<HTMLInputElement>('[data-fiber=density]');
        input.value = String(i);
        this.fiberControls.change(input, true, app);
        this.open('fibers');
        return;
      }
      case 'weaveTab':
        this.fiberControls.tab = i;
        this.open('fibers');
        $('.weave-scroll').scrollTop = 0;
        return;
      case 'weaveApply':
        if (this.opened === 'fibers') this.fiberControls.apply(app);
        return;
      case 'weaveSafe':
        app.safe();
        return;
      case 'detach':
        app.takeCamera();
        r.follow = -1;
        r.contactFollow = false;
        this.close();
        break;
      case 'close':
      case 'done':
        this.close();
        break;
      case 'scene':
        app.load(i);
        break;
      case 'speed':
        config.rate = rates[i]!;
        config.paused = false;
        view.post.cancel();
        this.close();
        break;
      case 'pause':
        app.pause();
        break;
      case 'step':
        app.pause(true);
        break;
      case 'reset':
        app.load(director.index);
        break;
      case 'camera':
        app.takeCamera();
        r.setMode(i, w, shot);
        if (i === 2 || i === 3 || i === 4) this.open('cameras');
        else this.close();
        break;
      case 'macro':
        if (i === 2 && !view.stick.visible) {
          this.notice('La punta se muestra cuando la blanca está lista.');
          return;
        }
        app.takeCamera();
        r.macro(i, w);
        if (i === 6 && r.subject === 0 && w.canShoot()) r.yaw = -shot.angle;
        if (i === 6)
          this.notice(
            'Contacto · bola ' + (r.subject || 'blanca') + ' · Rueda para acercar, 1 para volver',
            2400,
          );
        if (i === 2) {
          r.target.copy(view.stick.position);
          r.yaw = 0.35 - shot.angle;
        }
        this.close();
        break;
      case 'ball':
        app.selected = i;
        if (w.balls[i]!.active) r.subject = i;
        this.open('move');
        break;
      case 'rack':
        app.load(9);
        w.rack();
        shot.angle = 0;
        break;
      case 'fire':
        app.shoot();
        break;
      case 'replay':
        app.repeat();
        break;
      case 'center':
        shot.side = shot.vertical = 0;
        this.open('aim');
        break;
      case 'applyChalk':
        if (!w.canShoot()) {
          this.notice('El taco se puede entizar con la blanca en reposo.');
          break;
        }
        shot.chalk = 1;
        app.sound.play('chalk', view.stick.position, 0.34);
        view.particles.puff(view.stick.position, 0.29);
        this.open('aim');
        break;
      case 'hide':
        this.close();
        this.root.classList.toggle('invisible');
        break;
      case 'save':
        app.save();
        break;
      case 'accum':
        config.paused = true;
        view.post.accumulate();
        break;
      case 'full':
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen)
          document.documentElement
            .requestFullscreen()
            .catch(() => this.notice('El navegador no permite la pantalla completa.'));
        else this.notice('Pantalla completa no disponible.');
    }
    this.sync();
  }
  spin(x: number, y: number) {
    const k = Math.max(1, Math.hypot(x, y) / 0.52);
    this.app.view.post.cancel();
    this.app.shot.side = x / k;
    this.app.shot.vertical = y / k;
    this.sync();
  }
  private change(el: HTMLInputElement, commit: boolean) {
    const { view, shot } = this.app,
      r = view.rig;
    if (el.dataset.fiber) {
      this.fiberControls.change(el, commit, this.app);
      return;
    }
    const key = el.dataset.key;
    if (el.id === 'power') {
      shot.power = +el.value / 100;
      this.sync();
      return;
    }
    if (!key) return;
    let val = +el.value;
    if (el.type === 'range') {
      gradient(el);
      el.parentElement!.querySelector('output')!.textContent = el.value + el.dataset.unit;
    }
    if (el.tagName === 'SELECT' && !commit) return;
    view.post.cancel();
    if (key === 'textileView') {
      textileConfig.view = val;
      if (val && config.view) view.debug.set(0);
    } else if (key === 'working') {
      r.radius = val * 0.001;
      r.updateProjection();
    } else if (key === 'tilt') r.pitch = (val * Math.PI) / 180;
    else if (key === 'contactEV') r.contactEV = val;
    else if (key === 'offset') r.offset = val;
    else if (key === 'profile') {
      if (el.value !== 'Custom') Object.assign(config, quality[el.value as keyof typeof quality]);
      config.profile = el.value;
      view.apply();
    } else if (key === 'subject') {
      r.subject = val;
      if (r.mode === 2 || r.mode === 3) r.follow = val;
    } else if (key === 'view') {
      view.debug.set(val);
      if (val) textileConfig.view = 0;
    } else if (key === 'angle') shot.angle = (val * Math.PI) / 180;
    else if (key === 'elevation') shot.elevation = val;
    else if (key === 'side' || key === 'vertical') {
      shot[key] = val * 0.01;
      this.spin(shot.side, shot.vertical);
    } else if (key === 'hz' || key === 'iterations') {
      if (!commit) return;
      config[key] = this.app.w[key] = val;
    } else if (qualityFields.includes(key as keyof Quality)) {
      if (!commit) return;
      config[key as keyof Quality] = val;
      config.profile = 'Custom';
      view.apply();
    } else {
      if (key === 'focus') config.auto = false;
      if (key === 'volume') val /= 100;
      Object.assign(config, { [key]: el.type === 'checkbox' ? el.checked : val });
      if (key === 'focal') r.updateProjection();
      if (key === 'muted' && !config.muted) this.app.sound.start();
    }
    if (commit && this.opened) this.open(this.opened);
    this.sync();
  }
}
