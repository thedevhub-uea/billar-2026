import { World } from './sim/world.ts';
import { initialShot } from './sim/cue.ts';
import { Director } from './sim/scenarios.ts';
import { View } from './view/render.ts';
import { ResolutionController } from './resolution-controller';
import { Meter } from './view/metrics.ts';
import { Sound } from './audio.ts';
import {
  textileConfig as textile,
  validate,
  visualPreset,
  type Preset,
  type FiberSettings,
} from './fiber-settings.ts';
import { config } from './config.ts';
import { snapshot } from './sim/replay.ts';
import { UI } from './ui/interface.ts';
import { input } from './ui/input.ts';

export class App {
  w = new World();
  view = new View(this.w);
  shot = { ...initialShot };
  director = new Director(this.w, this.view.rig, this.shot);
  meter = new Meter(this.view);
  private resolution = new ResolutionController();
  sound = new Sound();
  selected = 0;
  moving = false;
  lost = false;
  private verifyAllocation = false;
  replay?: () => void;
  ui = new UI(this);
  private animation = 0;
  last = 0;
  lastStats = 0;
  constructor() {
    this.w.hz = config.hz;
    this.w.iterations = config.iterations;
    this.w.cloth.configure(textile, 0);
    this.load(9);
    this.w.onImpact = (e) => {
      this.sound.impact(e);
      this.view.particles.hit(e);
      if (e.kind === 'cue') this.shot.chalk = Math.max(0, this.shot.chalk - 0.14);
    };
    input(this);
    const events = new AbortController();
    const options = { signal: events.signal };
    this.view.renderer.domElement.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
        this.lost = true;
        cancelAnimationFrame(this.animation);
        config.paused = true;
        this.view.post.cancel();
        try {
          sessionStorage.setItem('billiards-recovery', 'true');
        } catch {
          /* Storage is optional. */
        }
        this.ui.notice(
          'Contexto gráfico perdido. Al recuperarlo se conservará la mesa en pausa.',
          30000,
        );
      },
      options,
    );
    this.view.renderer.domElement.addEventListener(
      'webglcontextrestored',
      () => {
        this.meter = new Meter(this.view);
        this.safe();
        this.lost = false;
        this.saving = false;
        this.last = this.elapsed = 0;
        try {
          sessionStorage.removeItem('billiards-recovery');
        } catch {
          /* Optional storage. */
        }
        this.animation = requestAnimationFrame(this.frame);
      },
      options,
    );
    window.addEventListener('pagehide', (e) => {
      if (e.persisted) return;
      events.abort();
      this.meter.dispose();
      cancelAnimationFrame(this.animation);
      void this.sound.ctx?.close();
      this.view.dispose();
    });
    this.frame(performance.now());
  }
  configureFibers(s: FiberSettings, name: Preset = 'Custom') {
    validate(s, this.view.renderer.capabilities.maxTextureSize);
    this.w.cloth.configure(s, this.w.time);
    this.verifyAllocation = true;
    Object.assign(textile, s, { preset: name, view: textile.view });
    this.view.post.cancel();
    this.ui.sync();
  }
  safe() {
    this.configureFibers(visualPreset('Performance', textile), 'Performance');
    textile.view = 0;
    this.ui.close();
    this.ui.notice('Performance · textura sin geometría. Se conserva el estado de la mesa.', 4600);
  }
  load(index: number) {
    this.view.post.cancel();
    this.view.particles.reset();
    this.selected = 0;
    this.director.load(index);
    this.view.bags.forEach((b) => b.update(true));
    this.replay = undefined;
    this.ui.close();
    this.ui.sync();
  }
  takeCamera() {
    this.view.post.cancel();
    this.director.cameraOverride = true;
  }
  manual() {
    this.view.post.cancel();
    this.director.scripted = false;
  }
  shoot() {
    if (!this.w.canShoot()) {
      this.ui.notice(
        !this.w.balls[0]!.active
          ? 'Añade la blanca con Colocar bolas o elige Sandbox libre.'
          : this.w.balls[0]!.bag >= 0 || this.w.balls[0]!.p.y < 0
            ? 'Recupera la blanca en Colocar bolas.'
            : 'Espera a que la blanca se detenga.',
      );
      return;
    }
    this.manual();
    this.ui.close();
    this.replay = snapshot(this.w, this.shot);
    this.w.shoot(this.shot);
    config.paused = false;
    this.ui.sync();
  }
  repeat() {
    if (!this.replay) {
      this.load(this.director.index);
      return;
    }
    this.manual();
    this.view.particles.reset();
    this.replay();
    const sim = this.w.cloth.settings;
    if (
      Object.keys(sim).some((k) => sim[k as keyof typeof sim] !== textile[k as keyof typeof sim])
    ) {
      Object.assign(textile, sim, { preset: 'Custom' });
      this.ui.notice('Repetición con los ajustes de simulación del tiro original.');
    }
    this.view.bags.forEach((b) => b.update(true));
    if (config.hz !== this.w.hz || config.iterations !== this.w.iterations)
      config.profile = 'Custom';
    config.hz = this.w.hz;
    config.iterations = this.w.iterations;
    config.paused = false;
    this.ui.sync();
  }
  pause(step = false) {
    this.view.post.cancel();
    config.paused = step || !config.paused;
    if (step) this.director.advance(1 / 60);
    this.ui.sync();
  }
  saving = false;
  save() {
    if (!this.view.post.pending) this.view.frame(this.shot, 0);
    if (this.view.post.pending) {
      this.saving = true;
      return;
    }
    this.download();
  }
  private download() {
    this.saving = false;
    const a = document.createElement('a');
    a.download = 'Billiards-Reality-' + Date.now() + '.png';
    a.href = this.view.renderer.domElement.toDataURL();
    a.click();
  }
  elapsed = 0;
  sendTime = 0;
  frame = (now: number) => {
    if (this.lost) return;
    const start = performance.now(),
      real = this.last ? (now - this.last) * 0.001 : 0;
    this.last = now;
    this.elapsed += real;
    const { post, fibers } = this.view;
    if (!this.view.renderer.getContext().isContextLost() && post.ready(fibers)) {
      const dt = Math.min(0.12, this.elapsed);
      const q = this.meter.begin();
      if (!post.pending) {
        this.sendTime = 0;
        this.elapsed = 0;
        this.w.cloth.cost = 0;
        if (!config.paused) this.director.advance(dt * config.rate);
        else this.w.steps = 0;
        this.meter.simCPU = performance.now() - start;
      }
      this.view.frame(this.shot, dt);
      this.sendTime += performance.now() - start;
      this.meter.end(q, this.sendTime, real);
      if (!post.pending && !post.accum && !this.saving) {
        const enabled = config.adaptive && textile.mode !== 'Full Table Geometry';
        const factor = !enabled
          ? this.resolution.reset()
          : config.paused || document.hidden
            ? post.resolutionFactor
            : this.resolution.sample(real * 1000, this.meter.cpu, this.meter.gpu);
        if (post.resolutionFactor !== factor) {
          post.resolutionFactor = factor;
          post.resize();
        }
      }
      if (this.verifyAllocation) {
        this.verifyAllocation = false;
        const gl = this.meter.gl;
        const error = gl.getError();
        if (error !== gl.NO_ERROR && error !== gl.CONTEXT_LOST_WEBGL) {
          const message =
            error === gl.OUT_OF_MEMORY
              ? 'Memoria gráfica insuficiente.'
              : 'Error de WebGL ' + error + '.';
          if (textile.preset !== 'Performance') {
            this.safe();
            this.ui.notice(message + ' Se ha restaurado Performance.', 9000);
          } else {
            config.paused = true;
            this.view.post.cancel();
            this.ui.notice(
              message + ' Reduce la resolución general o reinicia la aplicación.',
              12000,
            );
          }
        }
      }
      if (!post.pending && this.saving) this.download();
      this.sound.update(this.view.rig.camera, this.w);
    } else this.meter.elapsed += real;
    if (now - this.lastStats > 220) {
      this.lastStats = now;
      this.ui.status();
    }
    this.animation = requestAnimationFrame(this.frame);
  };
}
