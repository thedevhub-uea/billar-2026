import { Vector3, Ray } from 'three';
import { PHYSICS_TICK_RATE as hz } from '@shared';
import type { Playback } from '../../engine/game-engine';
import { Director, ease } from '../../ignite/sdk/presentation';
import type { World } from '../../ignite/sim/world';
import { pockets, R } from '../../ignite/sim/table';
import type { Rig } from '../../ignite/view/camera';
import { config } from '../../ignite/config';
import { settings as s, reduced } from '../../ui/settings';

export const pocketIndex = [4, 3, 5, 1, 0, 2];
type Plan = {
  ball: number;
  bag: number;
  tick: number;
  kind: 'rail' | 'contact' | 'follow' | 'final' | 'combo';
  side: number;
};
export function sequence(pb: Readonly<Playback>, gameBall: number, serial: number) {
  const timeline = new Director<Plan>();
  const pots = pb.result.events.flatMap((e) => (e.type === 'ball_potted' ? [e] : []));
  const count = pots.filter((e) => e.ball).length;
  const important = count >= 2 || pots.some((e) => e.ball === gameBall);
  if (!s.cinema || reduced() || (pb.shooter === 'cpu' && !s.cpuCinema) || (s.special && !important))
    return timeline;
  let until = -1;
  for (const [i, p] of pots.entries()) {
    const final = p.ball === gameBall;
    const side = (serial + i) % 2 ? 1 : -1;
    const bag = pocketIndex[p.pocket]!;
    const duration = (s.duration / 100) * (pb.shooter === 'cpu' ? 0.68 : 1);
    const lead = hz * duration * (important ? 0.64 : 0.5);
    const tail = hz * duration * (important ? 0.54 : 0.47);
    const start = Math.max(0, p.tick - lead);
    // Simultaneous pots share a view. Only the game ball can interrupt a drop.
    if (until >= 0 && p.tick < until + hz * 0.15 && !final) continue;
    const data: Plan = {
      ball: p.ball,
      bag,
      tick: p.tick,
      kind: final ? 'final' : count > 1 ? 'combo' : 'follow',
      side,
    };
    const cut = Math.max(start, until);
    const setup = [...pb.result.events]
      .reverse()
      .find(
        (e) =>
          e.tick < start - hz * 0.17 &&
          e.tick > start - hz * 0.66 &&
          ((e.type === 'ball_collision' && (e.a === p.ball || e.b === p.ball)) ||
            (e.type === 'cushion_hit' && e.ball === p.ball)),
      );
    if (setup && setup.tick > until + hz * 0.35 && s.intensity >= 45 && i === 0)
      timeline.add({
        id: 'lead',
        start: Math.max(0, setup.tick - hz * 0.19),
        end: start,
        priority: 1,
        data: {
          ...data,
          tick: setup.tick,
          kind: setup.type === 'cushion_hit' ? 'rail' : 'contact',
        },
      });
    until = p.tick + tail;
    timeline.add({
      id: 'drop' + i,
      start: final ? start : cut,
      end: until,
      priority: final ? 4 : 2,
      data,
    });
  }
  return timeline;
}
export type ShotFrame = NonNullable<ReturnType<Director<Plan>['sample']>>;
export function playbackRate(clip?: ShotFrame) {
  if (!clip || !s.slow || reduced()) return 1;
  return clip.priority === 1
    ? 0.79
    : clip.data.kind === 'follow'
      ? 0.74
      : clip.data.kind === 'combo'
        ? 0.57
        : 0.44;
}

/** A temporary lens. Never write into the user's orbit/zoom or top-down mode. */
export class Lens {
  private point = new Vector3();
  private previous = '';
  private active = false;
  private focus = 0;
  private focal = 0;
  private fov = 0;
  private near = 0;
  private up = new Vector3();
  private position = new Vector3();
  private rotation = new Vector3();
  restore(rig: Rig) {
    if (!this.active) return;
    const c = rig.camera;
    c.up.copy(this.up);
    c.position.copy(this.position);
    c.lookAt(this.rotation);
    c.fov = this.fov;
    c.near = this.near;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    config.focus = this.focus;
    config.focal = this.focal;
    config.dof = false;
    this.active = false;
  }
  reset() {
    this.previous = '';
  }
  pose(clip: ShotFrame, world: World, rig: Rig, dt: number, depth: boolean) {
    const c = rig.camera;
    this.active = true;
    this.focus = config.focus;
    this.focal = config.focal;
    config.focal = 34;
    this.fov = c.fov;
    this.near = c.near;
    this.up.copy(c.up);
    this.position.copy(c.position);
    c.getWorldDirection(this.rotation).add(c.position);
    const { data, progress, id } = clip;
    const b = world.balls[data.ball]!,
      hole = pockets[data.bag]!;
    const side = data.side,
      amount = s.intensity / 100;
    const drop = clip.priority > 1;
    const basket = drop && b.bag >= 0 && b.p.y < -0.062;
    const key = id + Number(basket);
    const aim = b.p.clone();
    const speed = b.v.length();
    if (drop)
      aim.lerp(hole, basket ? 1 : Math.min(0.4, 0.055 / Math.max(0.001, b.p.distanceTo(hole))));
    if (basket) aim.y = -0.14;
    else aim.y = Math.max(0.014, aim.y);
    if (this.previous !== key) this.point.copy(aim);
    this.previous = key;
    this.point.lerp(aim, 1 - Math.exp(-dt * 28));
    if (this.point.distanceTo(aim) > 0.048)
      this.point.lerp(aim, 1 - 0.048 / this.point.distanceTo(aim));
    const outward = Math.atan2(hole.x * 0.62, hole.z);
    const arc = (ease(progress) - 0.5) * amount * side;
    const theta = outward + Math.PI + side * 0.36 + arc;
    const low = data.kind === 'rail' || data.kind === 'contact';
    const lift = ease((progress - 0.18) / 0.5);
    const radius =
      (0.39 + 0.08 * Math.min(speed, 3) + 0.19 * (1 - amount)) * (c.aspect < 1 ? 1.38 : 1);
    const pitch = low ? 0.32 : 0.48 + lift * 0.88;
    const eye = basket
      ? new Vector3(
          Math.sin(outward + arc * 0.28) * 0.36,
          -0.012,
          Math.cos(outward + arc * 0.28) * 0.36,
        )
      : new Vector3().setFromSphericalCoords(radius, Math.PI / 2 - pitch, theta);
    eye.add(this.point);
    const ray = new Ray(eye, this.point.clone().sub(eye).normalize());
    if (
      !basket &&
      world.balls.some(
        (o) =>
          o.active &&
          o.id !== b.id &&
          o.bag < 0 &&
          o.p.distanceTo(eye) < radius &&
          ray.distanceToPoint(o.p) < R * 1.1,
      )
    ) {
      eye.copy(this.point).add(new Vector3(0, radius, 0.06));
    }
    if (s.shake && low)
      eye.y += 0.0025 * Math.sin(progress * 55) * Math.exp(-Math.abs(progress - 0.35) * 15);
    c.position.copy(eye);
    c.up.set(0, 1, 0);
    c.lookAt(this.point);
    c.near = 0.009;
    c.fov = (basket ? 39 : 34) + 8 * (1 - amount);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    config.focus = basket ? eye.distanceTo(this.point) : eye.distanceTo(b.p) - R * 0.8;
    config.dof = depth && s.depth;
    return basket ? 'basket' : drop && progress > 0.45 ? 'drop' : data.kind;
  }
}
