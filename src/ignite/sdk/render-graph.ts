import * as T from 'three';
import type { Profiler } from './performance.js';
export interface Surface {
  format: 'rgba8' | 'rgba16f';
  scale: number;
  depth?: boolean;
  persistent?: boolean;
}
export interface Pass {
  name: string;
  reads: string[];
  target?: Surface;
  budget: number;
  draw(inputs: readonly T.WebGLRenderTarget[]): void;
}
export function compileGraph(passes: readonly Pass[], output: string) {
  const nodes = new Map(passes.map((p) => [p.name, p]));
  if (nodes.size !== passes.length || nodes.get(output)?.target) throw Error('Invalid graph');
  const order: Pass[] = [],
    black = new Set<string>(),
    grey = new Set<string>();
  function visit(name: string) {
    if (grey.has(name)) throw Error('Cyclic pass ' + name);
    if (black.has(name)) return;
    const p = nodes.get(name);
    if (
      !p ||
      (!p.target && name !== output) ||
      !(p.budget >= 0 && Number.isFinite(p.budget)) ||
      !/^[a-zA-Z][\w-]{0,40}$/.test(name)
    )
      throw Error('Invalid pass ' + name);
    if (
      p.target &&
      (!['rgba8', 'rgba16f'].includes(p.target.format) ||
        !(p.target.scale > 0 && p.target.scale <= 1))
    )
      throw RangeError('Surface');
    grey.add(name);
    p.reads.forEach(visit);
    grey.delete(name);
    black.add(name);
    order.push(p);
  }
  visit(output);
  const last = new Map<string, number>();
  order.forEach((p, i) => p.reads.forEach((k) => last.set(k, i)));
  const slots: { target: Surface; until: number }[] = [];
  const plan = order.map((pass, i) => {
    const t = pass.target;
    if (!t) return { pass, slot: -1 };
    let slot = t.persistent
      ? -1
      : slots.findIndex(
          (s) =>
            s.until < i &&
            s.target.scale === t.scale &&
            s.target.format === t.format &&
            !!s.target.depth === !!t.depth,
        );
    if (slot === -1) slot = slots.length;
    slots[slot] = { target: t, until: t.persistent ? Infinity : last.get(pass.name)! };
    return { pass, slot };
  });
  return { plan, slots };
}
class Timers {
  private ext;
  private counter = 0;
  private sum = 0;
  private group = -1;
  private collected = 0;
  last?: number;
  private pending: { q: WebGLQuery; name: string; budget: number; frame: number }[] = [];
  constructor(
    private gl: WebGL2RenderingContext,
    private profile: Profiler,
    private count: number,
  ) {
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  }
  poll() {
    this.last = undefined;
    this.counter++;
    const gl = this.gl;
    if (!this.profile.enabled) {
      if (this.pending.length) this.dispose();
      return;
    }
    if (!this.ext || gl.isContextLost()) return;
    if (gl.getParameter(this.ext.GPU_DISJOINT_EXT)) {
      this.dispose();
      return;
    }
    while (
      this.pending.length &&
      gl.getQueryParameter(this.pending[0]!.q, gl.QUERY_RESULT_AVAILABLE)
    ) {
      const { q, name, budget, frame } = this.pending.shift()!;
      const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(q);
      if (frame !== this.group) {
        this.sum = 0;
        this.group = frame;
        this.collected = 0;
      }
      this.sum += ms;
      if (++this.collected === this.count) {
        this.last = this.sum;
        this.profile.record('gpuFrame', this.sum);
      }
      this.profile.record('gpu.' + name, ms);
      this.profile.record('excess.' + name, Math.max(0, ms - budget));
    }
  }
  begin() {
    const gl = this.gl;
    if (
      !this.ext ||
      this.pending.length >= 48 ||
      gl.isContextLost() ||
      gl.getQuery(this.ext.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)
    )
      return;
    const q = gl.createQuery();
    if (q) gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q);
    return q;
  }
  end(q: WebGLQuery, pass: Pass) {
    if (!this.ext || this.gl.isContextLost()) return;
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
    this.pending.push({ q, frame: this.counter, name: pass.name, budget: pass.budget });
  }
  dispose() {
    if (!this.gl.isContextLost()) for (const p of this.pending) this.gl.deleteQuery(p.q);
    this.pending.length = 0;
  }
}
export class RenderGraph {
  private targets: T.WebGLRenderTarget[] = [];
  private steps: {
    pass: Pass;
    inputs: T.WebGLRenderTarget[];
    target: T.WebGLRenderTarget | null;
  }[] = [];
  private timers?: Timers;
  private size = new T.Vector2();
  private closed = false;
  readonly bytes: number;
  constructor(
    private renderer: T.WebGLRenderer,
    passes: Pass[],
    output: string,
    private profile?: Profiler,
    limit = 256 * 1024 * 1024,
  ) {
    const { slots, plan } = compileGraph(passes, output);
    const size = renderer.getDrawingBufferSize(this.size);
    const hdr = renderer.extensions.has('EXT_color_buffer_float');
    const specs = slots.map(({ target: t }) => ({
      width: Math.max(1, Math.floor(t.scale * size.x)),
      height: Math.max(1, Math.floor(t.scale * size.y)),
      half: hdr && t.format === 'rgba16f',
      depth: t.depth ?? false,
    }));
    this.bytes = specs.reduce(
      (n, s) => n + s.width * s.height * ((s.half ? 8 : 4) + (s.depth ? 4 : 0)),
      0,
    );
    if (!Number.isFinite(limit) || this.bytes > limit) throw RangeError('Target budget');
    this.targets = specs.map(
      ({ width, height, half, depth }) =>
        new T.WebGLRenderTarget(width, height, {
          type: half ? T.HalfFloatType : T.UnsignedByteType,
          depthBuffer: depth,
          depthTexture: depth ? new T.DepthTexture(width, height, T.UnsignedIntType) : null,
        }),
    );
    const outputs = new Map<string, T.WebGLRenderTarget>();
    for (const { pass, slot } of plan) {
      const target = this.targets[slot] ?? null;
      if (target) outputs.set(pass.name, target);
      this.steps.push({ pass, target, inputs: pass.reads.map((k) => outputs.get(k)!) });
    }
    if (profile)
      this.timers = new Timers(
        renderer.getContext() as WebGL2RenderingContext,
        profile,
        plan.length,
      );
  }
  /** Sum only non-overlapping pass queries from the same complete frame. */
  get gpuMs() {
    return this.timers?.last;
  }
  execute() {
    if (this.closed) throw Error('Graph disposed');
    const r = this.renderer,
      previous = r.getRenderTarget(),
      reset = r.info.autoReset;
    if (reset) {
      r.info.reset();
      r.info.autoReset = false;
    }
    try {
      this.timers?.poll();
      for (const { pass, target, inputs } of this.steps) {
        const profile = this.profile?.enabled ? this.profile : undefined;
        const q = profile && this.timers?.begin(),
          start = profile && performance.now();
        try {
          r.setRenderTarget(target);
          pass.draw(inputs);
        } finally {
          if (q) this.timers!.end(q, pass);
          if (profile) profile.record('pass.' + pass.name, performance.now() - start!);
        }
      }
    } finally {
      r.setRenderTarget(previous);
      r.info.autoReset = reset;
    }
  }
  dispose() {
    if (this.closed) return;
    this.closed = true;
    this.timers?.dispose();
    for (const t of this.targets) t.dispose();
    this.targets.length = this.steps.length = 0;
  }
}
