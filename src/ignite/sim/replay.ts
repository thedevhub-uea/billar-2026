import type { World } from './world.ts';
import type { Shot } from './cue.ts';
export function snapshot(w: World, params: Shot) {
  const balls = w.balls.map((b) => ({
    active: b.active,
    onCloth: b.onCloth,
    bag: b.bag,
    p: b.p.clone(),
    v: b.v.clone(),
    w: b.w.clone(),
    q: b.q.clone(),
  }));
  const nets = w.nets.map((n) => ({
    quiet: n.quiet,
    asleep: n.asleep,
    load: n.load,
    speed: n.speed.clone(),
    offset: n.offset.clone(),
    rate: n.rate.slice(),
    bulge: n.bulge.slice(),
  }));
  const saved = { ...params },
    hz = w.hz,
    iterations = w.iterations;
  const trail = Array.from(w.cloth.active, (k) => [k, ...w.cloth.data.subarray(k, k + 4)]);
  const recent = structuredClone(w.cloth.trail),
    last = structuredClone(w.cloth.last),
    settings = { ...w.cloth.settings };
  const time = w.time,
    accumulator = w.accumulator,
    nextPrune = w.cloth.nextPrune;
  return () => {
    w.reset();
    w.time = time;
    w.accumulator = accumulator;
    w.cloth.configure(settings, time);
    w.cloth.nextPrune = nextPrune;
    w.cloth.last = structuredClone(last);
    w.cloth.trail = structuredClone(recent);
    w.hz = hz;
    w.iterations = iterations;
    balls.forEach((state, i) => {
      const b = w.balls[i]!;
      b.active = state.active;
      b.onCloth = state.onCloth;
      b.bag = state.bag;
      b.p.copy(state.p);
      b.v.copy(state.v);
      b.w.copy(state.w);
      b.q.copy(state.q);
    });
    nets.forEach((a, i) => {
      const n = w.nets[i]!;
      n.quiet = a.quiet;
      n.asleep = a.asleep;
      n.load = a.load;
      n.offset.copy(a.offset);
      n.speed.copy(a.speed);
      n.rate.set(a.rate);
      n.bulge.set(a.bulge);
    });
    for (const [k, ...d] of trail) {
      w.cloth.data.set(d, k);
      w.cloth.active.add(k!);
    }
    Object.assign(params, saved);
    w.shoot(params);
  };
}
