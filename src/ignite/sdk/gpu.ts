/** Only test immutable bounds against opaque depth. Advance revision on any
 * camera, viewport, geometry, occluder, depth state or context change. */
export interface OcclusionCandidate {
  id: number;
  priority: number;
  drawBounds(): void;
}
interface Visibility {
  misses: number;
  confirmed: number;
  submitted: number;
  query?: WebGLQuery;
}
/** Call before drawing candidates and after writing opaque occluder depth.
 * drawBounds must only draw geometry. Do not mix with other samples queries. */
export class OcclusionBudget {
  private entries = new Map<number, Visibility>();
  private revision = -1;
  private frame = 0;
  private closed = false;
  constructor(
    private gl: WebGL2RenderingContext,
    readonly budget = 8,
    readonly lifetime = 12,
  ) {
    if (
      !Number.isInteger(budget) ||
      budget < 1 ||
      budget > 128 ||
      !Number.isInteger(lifetime) ||
      lifetime < 2 ||
      lifetime > 120
    )
      throw RangeError('Query budget');
  }
  invalidate() {
    for (const entry of this.entries.values())
      if (entry.query && !this.gl.isContextLost()) this.gl.deleteQuery(entry.query);
    this.entries.clear();
  }
  test(revision: number, candidates: readonly OcclusionCandidate[]) {
    const gl = this.gl,
      hidden = new Set<number>(),
      target = gl.ANY_SAMPLES_PASSED_CONSERVATIVE;
    if (
      this.closed ||
      gl.isContextLost() ||
      !gl.isEnabled(gl.DEPTH_TEST) ||
      gl.isEnabled(gl.STENCIL_TEST) ||
      gl.isEnabled(gl.RASTERIZER_DISCARD) ||
      gl.isEnabled(gl.SAMPLE_COVERAGE) ||
      gl.isEnabled(gl.SAMPLE_ALPHA_TO_COVERAGE) ||
      !Number.isSafeInteger(revision) ||
      candidates.length > 4096 ||
      gl.getQuery(target, gl.CURRENT_QUERY) ||
      gl.getQuery(gl.ANY_SAMPLES_PASSED, gl.CURRENT_QUERY)
    ) {
      this.invalidate();
      return hidden;
    }
    if (revision !== this.revision) {
      this.invalidate();
      this.revision = revision;
    }
    const active = new Set(candidates.map((c) => c.id));
    if (active.size !== candidates.length) {
      this.invalidate();
      return hidden;
    }
    const now = ++this.frame;
    let pending = 0;
    for (const [id, e] of this.entries) {
      if (!active.has(id)) {
        if (e.query) gl.deleteQuery(e.query);
        this.entries.delete(id);
        continue;
      }
      if (e.query && gl.getQueryParameter(e.query, gl.QUERY_RESULT_AVAILABLE)) {
        const visible = gl.getQueryParameter(e.query, gl.QUERY_RESULT);
        gl.deleteQuery(e.query);
        e.query = undefined;
        e.misses = visible === false || visible === 0 ? Math.min(2, e.misses + 1) : 0;
        e.confirmed = now;
      }
      if (e.query) pending++;
      if (now - e.confirmed > this.lifetime) e.misses = 0;
      if (e.misses === 2) hidden.add(id);
    }
    const limit = Math.min(this.budget, 128 - pending);
    if (limit <= 0) return hidden;
    // Reuse stable visibility for half the validity window. Confirm the
    // first miss immediately and always fail open after a revision change.
    const reuse = this.lifetime <= 2 ? 0 : Math.floor(this.lifetime / 2);
    const queue = candidates
      .filter((c) => {
        const e = this.entries.get(c.id);
        return !e || (!e.query && (e.misses === 1 || now - e.confirmed >= reuse));
      })
      .sort(
        (a, b) =>
          (this.entries.get(a.id)?.submitted ?? 0) - (this.entries.get(b.id)?.submitted ?? 0) ||
          b.priority - a.priority,
      );
    if (!queue.length) return hidden;
    const color = gl.getParameter(gl.COLOR_WRITEMASK) as boolean[],
      depth = gl.getParameter(gl.DEPTH_WRITEMASK),
      cull = gl.isEnabled(gl.CULL_FACE);
    try {
      gl.colorMask(false, false, false, false);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      for (let i = 0; i < Math.min(limit, queue.length); i++) {
        const c = queue[i]!;
        const q = gl.createQuery();
        if (!q) {
          hidden.delete(c.id);
          continue;
        }
        const e: Visibility = this.entries.get(c.id) ?? { misses: 0, confirmed: now, submitted: 0 };
        e.query = q;
        e.submitted = now;
        this.entries.set(c.id, e);
        gl.beginQuery(target, q);
        try {
          c.drawBounds();
        } finally {
          gl.endQuery(target);
        }
      }
    } catch (error) {
      this.invalidate();
      throw error;
    } finally {
      gl.colorMask(color[0]!, color[1]!, color[2]!, color[3]!);
      gl.depthMask(depth);
      if (cull) gl.enable(gl.CULL_FACE);
    }
    return hidden;
  }
  dispose() {
    this.invalidate();
    this.closed = true;
  }
}

export interface ColorLevel {
  rgba: Uint8Array<ArrayBuffer>;
  bc1?: Uint8Array<ArrayBuffer>;
}
/** Trusted opaque linear-color atlas, complete mip chain, one owner.
 * Never use lossy blocks for normals, IDs, depth, masks or other data. */
export function uploadColorAtlas(
  gl: WebGL2RenderingContext,
  size: number,
  levels: readonly ColorLevel[],
  anisotropy = 1,
) {
  if (
    !Number.isInteger(size) ||
    size < 4 ||
    size > Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)) ||
    (size & (size - 1)) !== 0 ||
    levels.length !== 1 + Math.log2(size) ||
    !Number.isFinite(anisotropy) ||
    gl.isContextLost() ||
    gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING) ||
    gl.getParameter(gl.UNPACK_ROW_LENGTH) ||
    gl.getParameter(gl.UNPACK_SKIP_PIXELS) ||
    gl.getParameter(gl.UNPACK_SKIP_ROWS) ||
    gl.getParameter(gl.UNPACK_ALIGNMENT) > 4
  )
    throw RangeError('Atlas dimensions');
  const bc = gl.getExtension('WEBGL_compressed_texture_s3tc');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const useBlocks =
    bc && levels.every((l, i) => l.bc1?.byteLength === 8 * Math.ceil((size >> i) / 4) ** 2);
  if (levels.some((l, i) => l.rgba.byteLength !== 4 * (size >> i) ** 2))
    throw RangeError('Atlas level');
  const previous = gl.getParameter(gl.TEXTURE_BINDING_2D);
  const texture = gl.createTexture();
  if (!texture) throw Error('Texture allocation');
  const target = gl.TEXTURE_2D;
  let bytes = 0;
  try {
    gl.bindTexture(target, texture);
    for (const [i, l] of levels.entries()) {
      const w = size >> i;
      if (useBlocks) {
        gl.compressedTexImage2D(target, i, bc.COMPRESSED_RGB_S3TC_DXT1_EXT, w, w, 0, l.bc1!);
        bytes += l.bc1!.byteLength;
      } else {
        gl.texImage2D(target, i, gl.RGBA8, w, w, 0, gl.RGBA, gl.UNSIGNED_BYTE, l.rgba);
        bytes += l.rgba.byteLength;
      }
    }
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (aniso)
      gl.texParameterf(
        target,
        aniso.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT), Math.max(1, anisotropy)),
      );
  } catch (error) {
    gl.deleteTexture(texture);
    throw error;
  } finally {
    gl.bindTexture(target, previous);
  }
  return {
    texture,
    bytes,
    format: useBlocks ? 'bc1' : 'rgba8',
    dispose: () => gl.deleteTexture(texture),
  };
}
