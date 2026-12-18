import type { Water } from './fields.js';
import R from '@dimforge/rapier3d-compat';
import { Vector3, Quaternion } from 'three';
import type { Object3D } from 'three';
import { Events, type PhysicsBackend } from './runtime.js';
export { R as Rapier };
export type Body = R.RigidBody;
export type XYZ = [number, number, number];
export type Shape =
  | { box: XYZ }
  | { radius: number; capsule?: number; cylinder?: number }
  | { hull: Float32Array }
  | { mesh: Float32Array; indices: Uint32Array }
  | { heights: Float32Array; rows: number; cols: number; scale: XYZ };
export type BodySpec = {
  kind?: 'dynamic' | 'fixed' | 'kinematic';
  position: XYZ;
  rotation?: R.Rotation;
  shape: Shape;
  mass?: number;
  friction?: number;
  bounce?: number;
  ccd?: boolean;
  sensor?: boolean;
  groups?: number;
  gravity?: number;
  damping?: number;
  sleep?: boolean;
};
export const surfaces = {
  ice: 0.02,
  wood: 0.45,
  metal: 0.32,
  concrete: 0.82,
  rubber: 1.2,
  dirt: 0.6,
  grass: 0.55,
  sand: 0.75,
  fabric: 0.5,
  glass: 0.25,
  resin: 0.22,
};
function positive(values: ArrayLike<number>) {
  for (let i = 0; i < values.length; i++)
    if (!Number.isFinite(values[i]) || values[i]! <= 0)
      throw RangeError('Expected positive dimensions');
}
function collider(s: Shape) {
  const c = R.ColliderDesc;
  if ('box' in s) {
    positive(s.box);
    return c.cuboid(s.box[0] / 2, s.box[1] / 2, s.box[2] / 2);
  }
  if ('radius' in s) {
    positive([s.radius]);
    if (s.capsule !== undefined) {
      positive([s.capsule]);
      return c.capsule(s.capsule / 2, s.radius);
    }
    if (s.cylinder !== undefined) {
      positive([s.cylinder]);
      return c.cylinder(s.cylinder / 2, s.radius);
    }
    return c.ball(s.radius);
  }
  if ('heights' in s) {
    positive([s.rows, s.cols, ...s.scale]);
    if (
      !Number.isInteger(s.rows) ||
      !Number.isInteger(s.cols) ||
      s.heights.length !== (s.rows + 1) * (s.cols + 1) ||
      !s.heights.every(Number.isFinite)
    )
      throw Error('Invalid heightfield');
    return c.heightfield(s.rows, s.cols, s.heights, new Vector3(...s.scale));
  }
  const a = 'mesh' in s ? s.mesh : s.hull;
  if (a.length % 3 || !a.every(Number.isFinite)) throw Error('Invalid vertices');
  if ('mesh' in s) {
    if (!s.indices.length || s.indices.length % 3 || s.indices.some((i) => i >= a.length / 3))
      throw Error('Invalid triangle indices');
    return c.trimesh(a, s.indices);
  }
  if (a.length < 12) throw Error('Insufficient hull vertices');
  const desc = c.convexHull(a);
  if (!desc) throw Error('Degenerate hull');
  return desc;
}

let initialized: Promise<void> | undefined;
export class PhysicsWorld implements PhysicsBackend {
  readonly contacts = new Events<{ a: number; b: number; started: boolean }>();
  private queue = new R.EventQueue(true);
  private closed = false;
  get disposed() {
    return this.closed;
  }
  private constructor(readonly raw: R.World) {}
  static async create(gravity: XYZ = [0, -9.81, 0], snapshot?: Uint8Array) {
    if (!gravity.every(Number.isFinite)) throw RangeError('Gravity');
    await (initialized ??= R.init().catch((e) => {
      initialized = undefined;
      throw e;
    }));
    return new PhysicsWorld(
      snapshot ? R.World.restoreSnapshot(snapshot) : new R.World(new Vector3(...gravity)),
    );
  }
  private check() {
    if (this.closed) throw Error('World disposed');
  }
  add(spec: BodySpec) {
    this.check();
    const {
      kind = 'fixed',
      position,
      shape,
      friction = 0.6,
      bounce = 0,
      gravity = 1,
      damping = 0,
    } = spec;
    if (
      ![...position, friction, bounce, gravity, damping].every(Number.isFinite) ||
      friction < 0 ||
      bounce < 0 ||
      bounce > 1 ||
      damping < 0
    )
      throw RangeError('Body parameters');
    if (kind !== 'fixed' && ('mesh' in shape || 'heights' in shape))
      throw Error('Static mesh required');
    const desc =
      kind === 'dynamic'
        ? R.RigidBodyDesc.dynamic()
        : kind === 'kinematic'
          ? R.RigidBodyDesc.kinematicPositionBased()
          : R.RigidBodyDesc.fixed();
    desc
      .setTranslation(...position)
      .setCcdEnabled(spec.ccd ?? false)
      .setGravityScale(gravity)
      .setLinearDamping(damping)
      .setCanSleep(spec.sleep ?? true);
    if (spec.rotation) {
      const q = new Quaternion().copy(spec.rotation);
      positive([q.lengthSq()]);
      desc.setRotation(q.normalize());
    }
    const c = collider(shape)
      .setFriction(friction)
      .setRestitution(bounce)
      .setSensor(spec.sensor ?? false)
      .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
    // Default Rapier pairs exclude kinematic actors crossing fixed sensors.
    if (spec.sensor) c.setActiveCollisionTypes(R.ActiveCollisionTypes.ALL);
    if (spec.mass !== undefined) {
      positive([spec.mass]);
      c.setMass(spec.mass);
    }
    if (spec.groups !== undefined) c.setCollisionGroups(spec.groups);
    const body = this.raw.createRigidBody(desc);
    try {
      this.raw.createCollider(c, body);
      return body;
    } catch (e) {
      this.raw.removeRigidBody(body);
      throw e;
    }
  }
  private transient: { body: Body; force: Vector3; torque: Vector3 }[] = [];
  /** Four vertical probes over a rectangular waterplane, with linear relative drag. */
  buoyancy(
    body: Body,
    field: Water,
    halfWidth: number,
    halfLength: number,
    halfHeight: number,
    density = 1000,
  ) {
    this.check();
    positive([halfWidth, halfLength, halfHeight, density]);
    const pos = body.translation(),
      rotation = body.rotation(),
      mass = body.mass();
    const force = new Vector3(),
      torque = new Vector3();
    for (const x of [-halfWidth, halfWidth])
      for (const z of [-halfLength, halfLength]) {
        const p = new Vector3(x, -halfHeight, z).applyQuaternion(rotation).add(pos);
        if (Math.max(Math.abs(p.x), Math.abs(p.z)) >= (field.size * field.spacing) / 2) continue;
        const water = field.sample(p.x, p.z);
        const h = Math.min(2 * halfHeight, water.depth, water.height - p.y);
        if (h <= 0) continue;
        const displaced = density * halfWidth * halfLength * h;
        const velocity = body.velocityAtPoint(p);
        const f = water.velocity
          .sub(velocity)
          .multiplyScalar(Math.min(mass * 0.25, displaced) * 1.5);
        f.y = -this.raw.gravity.y * displaced - velocity.y * Math.min(mass * 0.25, displaced) * 5;
        force.add(f);
        torque.add(p.sub(body.worldCom()).cross(f));
      }
    if (force.lengthSq() + torque.lengthSq() === 0) return;
    body.addForce(force, true);
    body.addTorque(torque, true);
    this.transient.push({ body, force, torque });
  }
  step(dt: number) {
    this.check();
    positive([dt]);
    this.raw.timestep = dt;
    try {
      this.raw.step(this.queue);
    } finally {
      // Remove only this tick's fluid contribution, preserving any other user forces.
      for (const { body, force, torque } of this.transient)
        if (body.isValid()) {
          body.addForce(force.negate(), false);
          body.addTorque(torque.negate(), false);
        }
      this.transient.length = 0;
    }
    const events: { a: number; b: number; started: boolean }[] = [];
    this.queue.drainCollisionEvents((a, b, started) => events.push({ a, b, started }));
    for (const event of events) this.contacts.emit(event);
  }
  ray(origin: R.Vector, direction: R.Vector, max: number, exclude?: Body) {
    this.check();
    positive([max]);
    const d = new Vector3().copy(direction);
    positive([d.length()]);
    return this.raw.castRay(
      new R.Ray(origin, d.normalize()),
      max,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      exclude,
    );
  }
  sweep(shape: R.Shape, origin: R.Vector, delta: R.Vector, exclude?: Body) {
    this.check();
    return this.raw.castShape(
      origin,
      new Quaternion(),
      delta,
      shape,
      0,
      1,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      exclude,
    );
  }
  snapshot() {
    this.check();
    if (this.transient.length) throw Error('Snapshot between steps only');
    return this.raw.takeSnapshot();
  }
  dispose() {
    if (this.closed) return;
    this.closed = true;
    this.contacts.clear();
    this.transient.length = 0;
    this.queue.free();
    this.raw.free();
  }
}

export function followBody(body: Body, node: Object3D) {
  const p = new Vector3().copy(body.translation()),
    q = new Quaternion().copy(body.rotation());
  const next = p.clone(),
    rotation = q.clone();
  return {
    capture() {
      p.copy(next);
      q.copy(rotation);
      next.copy(body.translation());
      rotation.copy(body.rotation());
    },
    draw(alpha: number) {
      node.position.lerpVectors(p, next, alpha);
      node.quaternion.slerpQuaternions(q, rotation, alpha);
    },
  };
}

export class Character {
  readonly body: Body;
  readonly controller: R.KinematicCharacterController;
  velocity = new Vector3();
  grounded = false;
  private grace = 0;
  private buffered = 0;
  private jumps = 0;
  private support?: Body;
  private anchor = new Vector3();
  private position = new Vector3();
  constructor(
    readonly world: PhysicsWorld,
    start: XYZ,
    readonly options = { speed: 6, jump: 7, extraJumps: 0 },
  ) {
    this.body = world.add({
      position: start,
      kind: 'kinematic',
      shape: { radius: 0.32, capsule: 1 },
    });
    this.controller = world.raw.createCharacterController(0.015);
    this.controller.enableAutostep(0.28, 0.2, false);
    this.controller.enableSnapToGround(0.18);
    this.controller.setMaxSlopeClimbAngle(Math.PI / 4);
    this.controller.setMinSlopeSlideAngle(Math.PI / 4);
    this.controller.setApplyImpulsesToDynamicBodies(true);
  }
  respawn(position: XYZ) {
    if (!position.every(Number.isFinite)) throw RangeError('Spawn position');
    const p = new Vector3(...position);
    if (this.closed || this.world.disposed) throw Error('Character disposed');
    this.body.setTranslation(p, true);
    // A movement query can immediately follow a teleport, before world.step().
    this.world.raw.propagateModifiedBodyPositionsToColliders();
    this.body.setNextKinematicTranslation(p);
    this.velocity.setScalar(0);
    this.grace = this.buffered = this.jumps = 0;
    this.support = undefined;
    this.grounded = false;
  }
  move(dt: number, x: number, z: number, jump = false, sprint = false) {
    positive([dt]);
    if (this.closed || this.world.disposed) throw Error('Character disposed');
    if (!Number.isFinite(x + z)) throw RangeError('Movement');
    const { body, velocity: v, controller: c } = this;
    this.grace = this.grounded ? 0.1 : Math.max(0, this.grace - dt);
    this.buffered = jump ? 0.12 : Math.max(0, this.buffered - dt);
    const speed = (this.options.speed * (sprint ? 1.5 : 1)) / Math.max(1, Math.hypot(x, z));
    const gain = 1 - Math.exp(-(this.grounded ? 24 : 7) * dt);
    v.x += (speed * x - v.x) * gain;
    v.z += (speed * z - v.z) * gain;
    v.y = Math.max(-36, v.y - 18 * dt);
    if (
      this.buffered &&
      (this.grace || (this.jumps > 0 && this.jumps <= this.options.extraJumps))
    ) {
      v.y = this.options.jump;
      this.jumps++;
      this.grace = this.buffered = 0;
    }
    const pos = this.position.copy(body.translation()),
      delta = v.clone().multiplyScalar(dt);
    const previous = this.support;
    if (this.support?.isValid()) {
      const p = this.support;
      delta.add(this.anchor.applyQuaternion(p.rotation()).add(p.translation()).sub(pos));
    }
    this.support = undefined;
    c.computeColliderMovement(body.collider(0), delta, R.QueryFilterFlags.EXCLUDE_SENSORS);
    const moved = c.computedMovement();
    this.grounded = c.computedGrounded() && v.y <= 0;
    if (this.grounded) {
      v.y = 0;
      this.jumps = 0;
      for (let i = 0; i < c.numComputedCollisions(); i++) {
        const hit = c.computedCollision(i);
        const p = hit?.collider?.parent();
        if (hit && hit.normal1.y > 0.6 && p?.isKinematic()) {
          this.support = p;
          // Rapier may already include some tangential platform motion. On
          // level ground use the anchor displacement once, after sweeping
          // against every solid except the rider and its support.
          if (
            previous === p &&
            hit.normal1.y > 0.999 &&
            (moved.x !== delta.x || moved.z !== delta.z)
          ) {
            const collider = body.collider(0);
            const blocked = this.world.raw.castShape(
              pos,
              body.rotation(),
              { x: delta.x, y: moved.y, z: delta.z },
              collider.shape,
              0,
              1,
              true,
              R.QueryFilterFlags.EXCLUDE_SENSORS,
              undefined,
              collider,
              p,
            );
            if (!blocked) {
              moved.x = delta.x;
              moved.z = delta.z;
            }
          }
          break;
        }
      }
    } else if (v.y > 0 && moved.y < delta.y - 0.001) v.y = 0;
    body.setNextKinematicTranslation(pos.add(moved));
    if (this.support)
      this.anchor
        .copy(pos)
        .sub(this.support.translation())
        .applyQuaternion(new Quaternion().copy(this.support.rotation()).invert());
  }
  private closed = false;
  dispose() {
    if (this.closed || this.world.disposed) return;
    this.closed = true;
    this.world.raw.removeCharacterController(this.controller);
    if (this.body.isValid()) this.world.raw.removeRigidBody(this.body);
  }
}

export class Vehicle {
  readonly body: Body;
  readonly wheels: R.DynamicRayCastVehicleController;
  gear = 1;
  constructor(
    readonly world: PhysicsWorld,
    start: XYZ,
    readonly drive: 'front' | 'rear' | 'all' = 'all',
  ) {
    this.body = world.add({
      kind: 'dynamic',
      shape: { box: [1.7, 0.58, 3.4] },
      mass: 950,
      position: start,
      ccd: true,
      damping: 0.12,
    });
    const w = (this.wheels = world.raw.createVehicleController(this.body));
    w.indexUpAxis = 1;
    w.setIndexForwardAxis = 2;
    for (const z of [-1.12, 1.12])
      for (const x of [-0.84, 0.84]) {
        const i = w.numWheels();
        w.addWheel({ x, y: 0, z }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, 0.47, 0.34);
        w.setWheelSuspensionStiffness(i, 40);
        w.setWheelSuspensionCompression(i, 4.4);
        w.setWheelSuspensionRelaxation(i, 5);
        w.setWheelMaxSuspensionTravel(i, 0.24);
        w.setWheelFrictionSlip(i, 2.4);
      }
  }
  update(dt: number, throttle: number, steer: number, brake = 0, handbrake = false) {
    positive([dt]);
    if (this.closed || this.world.disposed) throw Error('Vehicle disposed');
    if (!Number.isFinite(throttle + steer + brake)) throw RangeError('Drive input');
    const w = this.wheels,
      speed = Math.abs(w.currentVehicleSpeed());
    this.gear = throttle < 0 ? -1 : Math.min(5, 1 + Math.floor(speed / 7));
    for (let i = 0; i < 4; i++) {
      const front = i < 2,
        powered = this.drive === 'all' || (this.drive === 'front') === front;
      const grip = w.wheelGroundObject(i)?.friction() ?? 0.65;
      w.setWheelFrictionSlip(i, Math.max(0.15, grip * 4));
      w.setWheelSteering(
        i,
        front ? (Math.max(-1, Math.min(1, steer)) * 0.52) / (1 + speed * 0.04) : 0,
      );
      const force = (Math.max(-1, Math.min(1, throttle)) * -7200) / (this.drive === 'all' ? 4 : 2);
      w.setWheelEngineForce(i, powered ? force / Math.sqrt(Math.abs(this.gear)) : 0);
      w.setWheelBrake(i, !front && handbrake ? 120 : Math.max(0, Math.min(1, brake)) * 45);
    }
    if (throttle || steer || brake || handbrake) this.body.wakeUp();
    w.updateVehicle(dt, R.QueryFilterFlags.EXCLUDE_SENSORS);
  }
  private closed = false;
  dispose() {
    if (this.closed || this.world.disposed) return;
    this.closed = true;
    this.world.raw.removeVehicleController(this.wheels);
    if (this.body.isValid()) this.world.raw.removeRigidBody(this.body);
  }
}
