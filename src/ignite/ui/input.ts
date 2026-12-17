import { Plane, Raycaster, Vector2, Vector3 as V } from 'three';
import { R, clamp } from '../sim/table.ts';
import type { App } from '../app.ts';
import { $ } from './interface.ts';
import { TOP_DOWN } from '../view/camera.ts';
import { CHARGE, aimAt, chargePower, nextAim } from '../view/top-down.ts';

export function input(app: App) {
  const { w, ui, view, shot } = app,
    rig = view.rig,
    canvas = view.renderer.domElement;
  const ray = new Raycaster(),
    plane = new Plane(new V(0, 1, 0), -R),
    bed = new Plane(new V(0, 1, 0), 0),
    ndc = new Vector2(),
    point = new V();
  let drag = false,
    lastX = 0,
    lastY = 0,
    dist = 0,
    pan = false,
    aim = false,
    place = false;
  const hit = (e: PointerEvent) => {
    ndc.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight);
    ray.setFromCamera(ndc, rig.camera);
    return ray.ray.intersectPlane(plane, point);
  };
  // Bird's-eye (2D) shot control: move to aim, hold to charge, release to shoot.
  // A short click locks the aim (to use the power slider and Tirar); another unlocks it.
  const top = {
    pressing: false,
    charging: false,
    locked: false,
    since: 0,
    powerBefore: shot.power,
    last: null as number | null,
    raf: 0,
  };
  const isTop = () => rig.mode === TOP_DOWN;
  function aimTop(e: PointerEvent) {
    if (!w.canShoot() || !hit(e)) return;
    const target = aimAt(w.balls[0]!.p, point);
    if (target === null) return;
    const next = nextAim(shot.angle, target, top.last, e.shiftKey);
    top.last = target;
    if (Math.abs(next - shot.angle) < 1e-7) return;
    app.manual();
    shot.angle = next;
  }
  function chargeTick() {
    if (!top.pressing) return;
    const held = (performance.now() - top.since) / 1000;
    if (held >= CHARGE.delay) {
      top.charging = true;
      shot.power = chargePower(held);
      ui.sync();
    }
    top.raf = requestAnimationFrame(chargeTick);
  }
  /** Stops a press in progress. Returns true if it was already charging. */
  function cancelTop() {
    if (!top.pressing) return false;
    const wasCharging = top.charging;
    top.pressing = top.charging = false;
    cancelAnimationFrame(top.raf);
    if (wasCharging) {
      shot.power = top.powerBefore;
      ui.sync();
    }
    return wasCharging;
  }
  function interact() {
    if (!app.sound.ctx || app.sound.ctx.state === 'suspended')
      app.sound.start().catch(() => ui.notice('Audio no disponible.'));
  }
  window.addEventListener('pointerdown', interact);
  const spin = $('.spin');
  function setSpin(e: PointerEvent) {
    const r = spin.getBoundingClientRect();
    ui.spin(
      ((e.clientX - r.left) / r.width - 0.5) / 0.71,
      (0.5 - (e.clientY - r.top) / r.height) / 0.71,
    );
    if (ui.opened === 'aim') ui.open('aim');
  }
  spin.onpointerdown = (e) => {
    spin.setPointerCapture(e.pointerId);
    setSpin(e);
  };
  spin.onpointermove = (e) => {
    if (spin.hasPointerCapture(e.pointerId)) setSpin(e);
  };
  spin.ondblclick = () => ui.spin(0, 0);
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (e.altKey && e.button === 0) {
      hit(e);
      if (
        ray.ray.intersectPlane(bed, point) &&
        Math.abs(point.x) <= 1.27 &&
        Math.abs(point.z) <= 0.635
      ) {
        app.takeCamera();
        rig.inspect(point);
        ui.sync();
      }
      return;
    }
    if (!['move', 'aim', 'stats', 'photo', 'fibers'].includes(ui.opened)) ui.close();
    if (isTop() && !app.moving) {
      if (e.button === 2) {
        if (cancelTop()) ui.notice('Tiro cancelado', 1200);
      } else if (e.button === 0 && w.canShoot()) {
        canvas.setPointerCapture(e.pointerId);
        top.pressing = true;
        top.charging = false;
        top.since = performance.now();
        top.powerBefore = shot.power;
        if (!top.locked) aimTop(e);
        top.raf = requestAnimationFrame(chargeTick);
      }
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    lastX = e.clientX;
    lastY = e.clientY;
    dist = 0;
    drag = true;
    pan = e.shiftKey || e.button === 1;
    aim = !pan && (e.button === 2 || rig.mode === 1);
    place = app.moving && !pan;
    if (place) {
      hit(e);
      const found = ray.intersectObjects(
        view.balls.filter((o) => o.visible),
        false,
      )[0]!;
      if (found) {
        app.selected = view.balls.indexOf(found.object as (typeof view.balls)[number]);
        rig.subject = app.selected;
        ui.open('move');
      }
      app.manual();
    }
  };
  canvas.onpointermove = (e) => {
    if (isTop() && !app.moving) {
      if (!top.locked) aimTop(e);
      return;
    }
    if (!drag) return;
    const dx = e.clientX - lastX,
      dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    dist += Math.hypot(dx, dy);
    if (dist < 2) return;
    app.takeCamera();
    if (pan) rig.pan(dx, dy);
    else if (place) {
      if (hit(e)) w.place(app.selected, point.x, point.z);
    } else if (aim) {
      shot.angle = Math.atan2(
        Math.sin(shot.angle + dx * 0.0023),
        Math.cos(shot.angle + dx * 0.0023),
      );
      if (rig.mode === 1) rig.pitch = clamp(rig.pitch + dy * 0.002, 0.015, 1.35);
    } else rig.orbit(dx, dy);
  };
  canvas.onlostpointercapture = () => {
    drag = false;
    cancelTop();
  };
  canvas.onpointerup = (e) => {
    if (isTop() && top.pressing) {
      // Use the clock, not the frame loop: frames can be slow or throttled.
      const held = (performance.now() - top.since) / 1000;
      top.pressing = top.charging = false;
      cancelAnimationFrame(top.raf);
      if (held >= CHARGE.delay) {
        shot.power = chargePower(held);
        ui.sync();
        top.locked = false;
        app.shoot();
      } else {
        if (e.pointerType === 'touch') {
          // No hover on a touch screen: a tap aims at the touched point.
          top.locked = false;
          aimTop(e);
          drag = false;
          return;
        }
        top.locked = !top.locked;
        if (!top.locked) aimTop(e);
        ui.notice(
          top.locked ? 'Dirección fijada · clic para soltarla' : 'Apuntas con el ratón',
          1400,
        );
      }
      drag = false;
      return;
    }
    if (drag && dist < 4 && !pan && hit(e)) {
      if (place) {
        if (!w.place(app.selected, point.x, point.z))
          ui.notice('Busca un espacio libre dentro de las bandas.');
      } else if (w.canShoot() && rig.mode !== 1 && rig.mode !== 4 && e.button === 0) {
        app.manual();
        const p = w.balls[0]!.p;
        shot.angle = Math.atan2(point.z - p.z, point.x - p.x);
      }
    }
    drag = false;
    if (ui.opened === 'aim') ui.open('aim');
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    if (isTop()) return;
    app.takeCamera();
    rig.zoom(e.deltaY);
  };
  window.addEventListener('keydown', (e) => {
    if (e.key === 'F8') {
      e.preventDefault();
      app.safe();
      return;
    }
    if (e.target instanceof HTMLInputElement && e.target.type === 'number') {
      if (e.key === 'Enter') {
        e.preventDefault();
        ui.action('weaveApply');
      }
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLSelectElement) return;
    interact();
    const k = e.key.toLowerCase();
    if (e.target instanceof HTMLInputElement && k.startsWith('arrow')) return;
    if (e.target === spin && k.startsWith('arrow')) {
      e.preventDefault();
      ui.spin(
        shot.side + (k === 'arrowLeft' ? -0.02 : k === 'arrowRight' ? 0.02 : 0),
        shot.vertical + (k === 'arrowUp' ? 0.02 : k === 'arrowDown' ? -0.02 : 0),
      );
      return;
    }
    if (
      e.target instanceof HTMLButtonElement &&
      e.target.matches(':focus-visible') &&
      (k === 'enter' || k === ' ')
    )
      return;
    rig.keys.add(k);
    if (rig.mode === 4 && ['a', 's', 'd', 'w', 'q', 'e'].includes(k)) {
      app.takeCamera();
      return;
    }
    if (k.startsWith('arrow')) {
      e.preventDefault();
      app.manual();
      if (k === 'arrowleft' || k === 'arrowright')
        shot.angle += (k === 'arrowright' ? 1 : -1) * (e.shiftKey ? 0.0005 : 0.0075);
      else shot.power = clamp(shot.power + (k === 'arrowup' ? 0.01 : -0.01), 0.01, 1);
      ui.sync();
      return;
    }
    if (e.repeat) return;
    if (k === 'escape' && cancelTop()) {
      ui.notice('Tiro cancelado', 1200);
    } else if (k === 'escape') {
      ui.root.classList.remove('invisible');
      ui.close();
      view.post.cancel();
    } else if (['1', '2', '3', '4', '5', '6'].includes(k)) ui.action('camera-' + (Number(k) - 1));
    else if (k === 'v') ui.action('camera-' + (isTop() ? 0 : TOP_DOWN));
    else {
      const actions: Record<string, string> = {
        ' ': 'pause',
        '.': 'step',
        enter: 'fire',
        m: 'move',
        r: 'reset',
        p: 'photo',
        d: 'stats',
        b: 'fibers',
        c: 'macro-6',
        h: 'hide',
        f: 'full',
        '?': 'help',
        t: 'aim',
      };
      const command = k === app.extension?.key ? app.extension.id : actions[k];
      if (command) {
        e.preventDefault();
        ui.action(command);
      }
    }
  });
  window.addEventListener('keyup', (e) => rig.keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => {
    drag = false;
    cancelTop();
    rig.keys.clear();
  });
}
