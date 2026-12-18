import * as T from 'three';
import { NX, NZ, side, areaMM, textileConfig as s } from '../fiber-settings.ts';
import { clamp, holeRadius, pockets, X, Z } from '../sim/table.ts';
import type { World } from '../sim/world.ts';
import { touching, type Globals } from './uniforms.ts';

const cells = NX * NZ;
const stride = NX + 1;
const fractions = new Float64Array(cells);
const smooth = (t: number) => t * t * (3 - 2 * t);
// Integrate only the small number of cells cut by a pocket.
// These weights serve diagnostics. The shader tests the actual root against the circle.
function integrate() {
  let area = 0;
  for (let k = 0; k < cells; k++) {
    const x = ((k % NX) + 0.5) * side - X,
      z = (Math.floor(k / NX) + 0.5) * side - Z;
    let part = 1;
    for (const p of pockets) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d > holeRadius + side * 0.708) continue;
      if (d < holeRadius - side * 0.708) {
        part = 0;
        break;
      }
      let hits = 0;
      const n = 128;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const u = x - p.x + ((i + 0.5) / n - 0.5) * side,
            v = z - p.z + ((j + 0.5) / n - 0.5) * side;
          if (u * u + v * v >= holeRadius ** 2) hits++;
        }
      part = hits / (n * n);
    }
    fractions[k] = part;
    area += part * side * side;
  }
  return area;
}
export const playingArea = integrate();
export const clothTiles = fractions.reduce((sum, n) => sum + Number(n > 0), 0);
export const enum Flags {
  Hole = 1,
  History = 2,
  Direct = 4,
  Ramp = 8,
}
function emptyStats() {
  return {
    represented: 0,
    expected: 0,
    submitted: 0,
    drawn: 0,
    tiles: 0,
    visibleTiles: 0,
    area: 0,
    coverage: 0,
    density: 0,
    hot: 0,
    contact: 0,
    high: 0,
    relativeSpeed: 0,
    planMs: 0,
    uploadMs: 0,
    draws: 0,
  };
}
export class Coverage {
  stats = emptyStats();
  reused = false;
  private key = '';
  private projected: number | undefined;
  private coverageScale = 1;
  private priority = new Uint8Array(cells);
  private saturated = false;
  private previousMask = new Uint8Array(cells);
  private vp = new T.Matrix4();
  private frustum = new T.Frustum();
  private mask = new Uint8Array(cells);
  private zoneMask = new Uint16Array(cells);
  private zoneMax = new Float32Array(cells);
  counts = new Uint32Array(cells);
  visible = new Uint8Array(cells);
  // A descriptor covers 2^i consecutive root indices, never an individual object.
  sizes = new Uint32Array(24);
  buckets = Array.from({ length: 24 }, () => new Uint32Array(cells));
  private field: Float32Array;
  constructor(private g: Globals) {
    this.field = g.layoutTex.value.image.data as unknown as Float32Array;
  }
  private mark(x: number, z: number, r: number, flag: number) {
    const minX = Math.max(0, Math.floor((x + X - r) / side)),
      maxX = Math.min(NX - 1, Math.floor((x + X + r) / side));
    const minZ = Math.max(0, Math.floor((z + Z - r) / side)),
      maxZ = Math.min(NZ - 1, Math.floor((z + Z + r) / side));
    for (let j = minZ; j <= maxZ; j++)
      for (let i = minX; i <= maxX; i++) this.mask[j * NX + i]! |= flag;
  }
  private zone(x: number, z: number, r: number, weight: number, id = -1) {
    const { field } = this,
      edge = Math.max(side * 0.8, r * (0.21 + 0.08 * s.transition)),
      ext = r + edge * 0.5;
    const after = id < 0;
    const pad = after ? side * Math.SQRT2 : side;
    const minX = Math.max(0, Math.ceil((x + X - ext - pad) / side)),
      maxX = Math.min(NX, Math.floor((x + X + ext + pad) / side));
    const minZ = Math.max(0, Math.ceil((z + Z - ext - pad) / side)),
      maxZ = Math.min(NZ, Math.floor((z + Z + ext + pad) / side));
    // Invert the smoothstep so that old imprints fade by the physical recovery law.
    const cap = after ? 0.5 - Math.sin(Math.asin(1 - 2 * weight) / 3) : 1;
    for (let j = minZ; j <= maxZ; j++) {
      const dz = j * side - Z - z;
      for (let i = minX; i <= maxX; i++) {
        const a = (i + j * stride) * 4;
        if (after && field[a + 2]! >= cap) continue;
        const dx = i * side - X - x,
          d2 = dx * dx + dz * dz;
        const dist = (ext - Math.sqrt(d2)) / edge;
        if (after) {
          field[a + 2] = Math.max(field[a + 2]!, Math.min(cap, dist));
        } else {
          field[a + 1] = Math.max(field[a + 1]!, smooth(clamp(dist)));
          if (i >= NX || j >= NZ) continue;
          const nx = Math.max(0, dx, -dx - side),
            nz = Math.max(0, dz, -dz - side);
          if (nx * nx + nz * nz >= ext * ext) continue;
          const k = i + j * NX;
          this.zoneMask[k]! |= 1 << id;
          this.zoneMax[k] = Math.max(
            this.zoneMax[k]!,
            smooth(clamp((ext - Math.sqrt(nx * nx + nz * nz)) / edge)),
          );
        }
      }
    }
  }
  update(
    w: World,
    camera: T.PerspectiveCamera,
    focus: T.Vector3,
    height = 0,
    budget = Infinity,
    follow = -1,
  ) {
    const previous = this.stats;
    this.reused = false;
    const start = performance.now(),
      { field, mask, g, sizes } = this,
      stats = (this.stats = emptyStats());
    const zones = s.mode === 'Dynamic Ball Zones',
      adaptive = s.mode === 'Adaptive LOD',
      none = s.mode === 'Texture Only';
    // Conservative distance to the cloth rectangle. Keep diagnostic and capture paths intact.
    const eye = camera.position;
    const distance = Math.hypot(
      Math.max(0, Math.abs(eye.x) - X),
      eye.y,
      Math.max(0, Math.abs(eye.z) - Z),
    );
    const pixels =
      (s.length * 1e-6 * height * camera.projectionMatrix.elements[5] * 0.5) /
      Math.max(1e-6, distance);
    // Projection uses the internal framebuffer (including DPR), with a conservative
    // envelope for all root orientations. Keep full macro and diagnostic detail.
    if (!adaptive || !s.lod || s.view || height <= 0) {
      this.projected = undefined;
      this.coverageScale = 1;
    } else {
      const first = this.projected === undefined;
      if (first || Math.abs(pixels - this.projected!) > 0.012 || pixels >= 0.65 || pixels <= 0.25)
        this.projected = pixels;
      const target = smooth(clamp((this.projected! - 0.25) / 0.4));
      const delta = target - this.coverageScale;
      this.coverageScale =
        first || pixels <= 0.25 || pixels >= 0.65 || Math.abs(delta) < 0.001
          ? target
          : this.coverageScale + delta * 0.35;
    }
    const scale = this.coverageScale;
    g.rootScale.value = scale;
    const peak = s.density * areaMM * scale,
      base = Math.min(peak, 0.055 * areaMM * scale);
    const startFade = s.distance * (0.94 - 0.05 * s.transition);
    const region = s.region * 0.001,
      exponent = 1 + s.transition * 0.45;
    const ramp = region * (0.3 + 0.155 * s.transition);
    const edge = Math.max(side * 0.8, s.zone * 0.001 * (0.21 + 0.08 * s.transition));
    g.population.value.set(focus.x, focus.z, zones ? s.zone * 0.001 : region, peak);
    g.detailRange.value.set(s.near, s.far, s.lod ? exponent : 0, zones ? edge : ramp);
    g.renderPolicy.value = none || !scale ? 0 : adaptive ? 1 : zones ? 2 : 3;
    g.liveZones.value = 0;
    g.drawRangeM.value.set(startFade, s.unlimited ? 0 : s.distance);
    mask.fill(0);
    if (zones) {
      field.fill(0);
      this.zoneMask.fill(0);
      this.zoneMax.fill(0);
    }
    if (zones) for (let a = 2; a < field.length; a += 4) field[a] = (-side * Math.SQRT2) / edge;
    const cloth = w.cloth,
      sim = cloth.settings,
      history = sim.enabled && sim.persistent;
    const margin =
      Math.max(sim.radius * 0.001, ((2 * X) / cloth.cols) * 1.08) + (2 * X) / cloth.cols;
    for (const b of w.balls) {
      if (!b.active || b.bag >= 0 || b.p.y < 0) continue;
      if (zones) {
        this.zone(b.p.x, b.p.z, s.zone * 0.001, 1, b.id);
        g.liveZones.value |= 1 << b.id;
      }
      if (!touching(b)) continue;
      const f = g.foot.value[b.id]!;
      stats.relativeSpeed = Math.max(stats.relativeSpeed, Math.hypot(f.x, f.y));
      stats.contact++;
      if (sim.enabled) this.mark(b.p.x, b.p.z, sim.radius * 0.001, Flags.Direct);
    }
    if (history)
      for (const p of cloth.trail.values()) {
        const age = (w.time - p.at) / cloth.tau;
        if (age > 6) continue;
        this.mark(p.x, p.z, margin + side, Flags.History);
        if (zones)
          this.zone(
            p.x,
            p.z,
            s.zone * 0.001,
            Math.exp(-Math.max(0, age - 0.12)) * smooth(clamp(6 - age)),
          );
      }
    // Corner integration estimates density. Bounds below are conservative for the entire tile.
    const key =
      adaptive && scale
        ? [
            height,
            scale,
            follow,
            budget,
            focus.x,
            focus.z,
            eye.x,
            eye.y,
            eye.z,
            ...camera.projectionMatrix.elements,
            ...camera.matrixWorldInverse.elements,
            s.length,
            s.thickness,
            s.density,
            s.near,
            s.far,
            s.transition,
            s.region,
            s.lod,
            s.unlimited,
            s.distance,
            s.view,
          ].join('|')
        : '';
    if (key && key === this.key) {
      let same = true;
      for (let i = 0; i < cells; i++)
        if (mask[i] !== (this.previousMask[i]! & (Flags.Direct | Flags.History))) {
          same = false;
          break;
        }
      // A moving imprint changes descriptor flags but not unsaturated geometry.
      if (!same && !this.saturated) {
        let hot = 0;
        for (let k = 0; k < cells; k++) {
          if (mask[k] && this.counts[k]) hot++;
          mask[k]! |= this.previousMask[k]! & (Flags.Hole | Flags.Ramp);
        }
        this.previousMask.set(mask);
        this.stats = {
          ...previous,
          hot,
          contact: stats.contact,
          relativeSpeed: stats.relativeSpeed,
          drawn: 0,
          draws: 0,
          planMs: performance.now() - start,
          uploadMs: 0,
        };
        return;
      }
      if (same) {
        mask.set(this.previousMask);
        this.stats = {
          ...previous,
          contact: stats.contact,
          relativeSpeed: stats.relativeSpeed,
          drawn: 0,
          draws: 0,
          planMs: performance.now() - start,
          uploadMs: 0,
        };
        this.reused = true;
        return;
      }
    }
    this.key = key;
    this.saturated = false;
    sizes.fill(0);
    this.visible.fill(0);
    this.counts.fill(0);
    if (!zones) {
      field.fill(0);
      this.zoneMask.fill(0);
    }
    if (none || !scale) {
      stats.planMs = performance.now() - start;
      return;
    }
    const vp = this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(vp);
    const extent = s.length * 0.000001 * 3.4 + s.thickness * 0.000001;
    const planes = this.frustum.planes;
    const offsets = planes.map(
      ({ normal: n, constant }) =>
        constant + (side * 0.5 + extent) * (Math.abs(n.x) + Math.abs(n.z)) + extent * Math.abs(n.y),
    );
    this.grid(eye, focus, base, peak, region, adaptive, zones);
    if (zones) g.layoutTex.value.needsUpdate = true;
    for (let k = 0; k < cells; k++) {
      const part = fractions[k]!;
      if (!part) continue;
      const j = Math.floor(k / NX),
        i = k - j * NX,
        a = (k + j) * 4,
        b = a + stride * 4;
      const d0 = field[a]!,
        d1 = field[a + 4]!,
        d2 = field[b]!,
        d3 = field[b + 4]!;
      let max = Math.max(d0, d1, d2, d3);
      const x = (i + 0.5) * side - X,
        z = (j + 0.5) * side - Z;
      if (zones || s.lod || adaptive) {
        let weight = 1;
        if (adaptive) {
          const ax = Math.max(0, Math.abs(x - focus.x) - side * 0.5),
            az = Math.max(0, Math.abs(z - focus.z) - side * 0.5);
          const d2 = ax * ax + az * az;
          weight =
            d2 >= region * region ? 0 : 1 - smooth(clamp(1 + (Math.sqrt(d2) - region) / ramp));
        }
        if (s.lod && weight > 0) {
          const ex = Math.max(0, Math.abs(x - eye.x) - side * 0.5),
            ez = Math.max(0, Math.abs(z - eye.z) - side * 0.5);
          const distance = Math.sqrt(ex * ex + ez * ez + eye.y ** 2);
          weight *= (1 - smooth(clamp((distance - s.near) / (s.far - s.near)))) ** exponent;
        }
        const factor = zones
          ? Math.max(this.zoneMax[k]!, field[a + 1]!, field[a + 5]!, field[b + 1]!, field[b + 5]!)
          : 1;
        max = Math.max(max, Math.fround(factor * (base + (peak - base) * weight)));
      }
      if (max < 0.0001) continue;
      let varying = max - Math.min(d0, d1, d2, d3) > 0.0001 || zones;
      let mean = (d0 + d1 + d2 + d3) * 0.25;
      let fraction = varying
        ? ((d0 > 0 ? 1 : 0) + (d1 > 0 ? 1 : 0) + (d2 > 0 ? 1 : 0) + (d3 > 0 ? 1 : 0)) * 0.25
        : 1;
      // Use the nearest possible point of the cell for a conservative budget.
      // At sub-tile working distances a sphere need not intersect any of its corners.
      if (!s.unlimited) {
        const dx = Math.abs(x - eye.x),
          dz = Math.abs(z - eye.z),
          h = side * 0.5;
        const nearest = Math.sqrt(Math.max(0, dx - h) ** 2 + Math.max(0, dz - h) ** 2 + eye.y ** 2);
        if (nearest >= s.distance) continue;
        if ((dx + h) ** 2 + (dz + h) ** 2 + eye.y ** 2 > startFade ** 2) {
          varying = true;
          const fade = (d: number) => 1 - smooth(clamp((d - startFade) / (s.distance - startFade)));
          max *= fade(nearest);
          let covered = 0,
            sum = 0;
          const samples = s.distance < side * 3 ? 24 : 4;
          for (let vi = 0; vi < samples; vi++)
            for (let ui = 0; ui < samples; ui++) {
              const u = (ui + 0.5) / samples,
                v = (vi + 0.5) / samples;
              const d = Math.sqrt(
                (x - eye.x + side * (u - 0.5)) ** 2 +
                  (z - eye.z + side * (v - 0.5)) ** 2 +
                  eye.y ** 2,
              );
              if (d >= s.distance) continue;
              const w = ((1 - u) * d0 + u * d1) * (1 - v) + ((1 - u) * d2 + u * d3) * v;
              if (w > 0) covered++;
              sum += w * fade(d);
            }
          fraction = covered / (samples * samples);
          mean = sum / (samples * samples);
        }
      }
      // Deterministic rounding avoids a density bias in uniform regions.
      const n = varying
        ? Math.ceil(max)
        : Math.floor(max + (Math.imul(k + 7, 2654435761) >>> 0) / 4294967296);
      if (!n) continue;
      this.counts[k] = n;
      stats.represented += n;
      stats.expected += part * (varying ? mean : n);
      stats.tiles++;
      stats.area += part * side * side * fraction;
      if (mean > 0.8 * peak) stats.high++;
      if (mask[k]!) stats.hot++;
      let inside = true;
      for (let p = 0; p < 6; p++) {
        const n = planes[p]!.normal;
        if (n.x * x + n.z * z + offsets[p]! < 0) {
          inside = false;
          break;
        }
      }
      if (!inside) continue;
      stats.submitted += n;
      stats.visibleTiles++;
      this.visible[k] = 1;
      if (varying) mask[k]! |= Flags.Ramp;
      if (part < 1) mask[k]! |= Flags.Hole;
      let bits = n;
      while (bits) {
        const e = 31 - Math.clz32(bits);
        this.buckets[e]![sizes[e]!++] = k;
        bits ^= 1 << e;
      }
    }
    if ((adaptive || zones) && stats.submitted > budget) {
      this.limit(w, follow, focus, region, base, budget);
    }
    if (key) this.previousMask.set(mask);
    stats.coverage = (stats.area / playingArea) * 100;
    stats.density = stats.expected / (playingArea * 1e6);
    stats.planMs = performance.now() - start;
  }
  private grid(
    eye: T.Vector3,
    focus: T.Vector3,
    base: number,
    peak: number,
    region: number,
    adaptive: boolean,
    zones: boolean,
  ) {
    const { field } = this;
    // In adaptive mode the analytical shader uses the base value everywhere
    // outside this disc. Only compute corner diagnostics within its bounds.
    let minX = 0,
      maxX: number = NX,
      minZ = 0,
      maxZ: number = NZ;
    if (adaptive) {
      for (let a = 0; a < field.length; a += 4) field[a] = base;
      minX = Math.max(0, Math.floor((focus.x + X - region) / side));
      maxX = Math.min(NX, Math.ceil((focus.x + X + region) / side));
      minZ = Math.max(0, Math.floor((focus.z + Z - region) / side));
      maxZ = Math.min(NZ, Math.ceil((focus.z + Z + region) / side));
    }
    for (let j = minZ; j <= maxZ; j++)
      for (let i = minX; i <= maxX; i++) {
        const a = (j * stride + i) * 4;
        const x = i * side - X,
          z = j * side - Z;
        let q = 1;
        if (s.lod) {
          const dx = x - eye.x,
            dz = z - eye.z;
          const d = Math.sqrt(dx * dx + dz * dz + eye.y * eye.y);
          const u = clamp((d - s.near) / (s.far - s.near));
          q = (1 - smooth(u)) ** (1 + s.transition * 0.45);
        }
        if (adaptive) {
          const dx = x - focus.x,
            dz = z - focus.z;
          const u = Math.sqrt(dx * dx + dz * dz) / region;
          field[a + 1] = 1 - smooth(clamp(1 + (u - 1) / (0.3 + 0.155 * s.transition)));
        }
        if (zones) field[a + 1] = Math.max(field[a + 1]!, smooth(clamp(field[a + 2]!)));
        const desired = zones
          ? field[a + 1]! * (base + (peak - base) * q)
          : base + (peak - base) * q * (adaptive ? field[a + 1]! : 1);
        field[a] = desired;
        field[a + 3] = field[a] / peak;
      }
  }
  private limit(
    w: World,
    follow: number,
    focus: T.Vector3,
    region: number,
    base: number,
    budget: number,
  ) {
    const { mask, stats, sizes } = this;
    // Allocate a single stable prefix per visible tile. Reserve half for
    // proportional coverage and spend the other half on the highest priorities.
    this.saturated = true;
    const tracked = w.balls[follow];
    const totals = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < cells; k++) {
      if (!this.visible[k]) continue;
      const x = ((k % NX) + 0.5) * side - X,
        z = (Math.floor(k / NX) + 0.5) * side - Z;
      const near = (cx: number, cz: number, r: number) => (x - cx) ** 2 + (z - cz) ** 2 <= r * r;
      const tier =
        mask[k]! & Flags.Direct
          ? 0
          : tracked?.active && near(tracked.p.x, tracked.p.z, region)
            ? 1
            : near(focus.x, focus.z, region)
              ? 2
              : this.counts[k]! > base + 1
                ? 3
                : mask[k]! & Flags.History
                  ? 4
                  : 5;
      this.priority[k] = tier;
      totals[tier]! += this.counts[k]!;
    }
    const quotas = totals.map((n) => Math.floor((budget * 0.5 * n) / stats.submitted));
    let spare = budget - quotas.reduce((sum, n) => sum + n, 0);
    for (let i = 0; i < quotas.length; i++) {
      const extra = Math.min(spare, totals[i]! - quotas[i]!);
      quotas[i]! += extra;
      spare -= extra;
    }
    const demand = totals.map(() => 0),
      allocated = totals.map(() => 0);
    let used = 0;
    sizes.fill(0);
    stats.visibleTiles = 0;
    for (let k = 0; k < cells; k++) {
      if (!this.visible[k]) continue;
      const tier = this.priority[k]!;
      demand[tier]! += this.counts[k]!;
      const next = Math.floor((demand[tier]! * quotas[tier]!) / totals[tier]!);
      let bits = next - allocated[tier]!;
      allocated[tier] = next;
      used += bits;
      this.counts[k] = bits;
      if (!bits) {
        this.visible[k] = 0;
        continue;
      }
      stats.visibleTiles++;
      while (bits) {
        const e = 31 - Math.clz32(bits);
        this.buckets[e]![sizes[e]!++] = k;
        bits ^= 1 << e;
      }
    }
    stats.submitted = used;
  }
  // RGB32F would have poorer unpack alignment on some WebGL drivers.
  pack(data: Float32Array, starts: Uint32Array) {
    let count = 0;
    const { sizes, buckets, mask, counts } = this;
    for (let e = 0; e < 24; e++) {
      starts[e] = count;
      const span = 1 << e;
      for (let i = 0; i < sizes[e]!; i++) {
        const k = buckets[e]![i]!,
          a = 4 * count++;
        data[a] = k;
        data[a + 1] = counts[k]! & (span - 1);
        data[a + 2] = mask[k]!;
        data[a + 3] = this.zoneMask[k]!;
      }
    }
    return count;
  }
}
