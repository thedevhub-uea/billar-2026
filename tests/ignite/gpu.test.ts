import { it, expect, vi } from 'vitest';
import { OcclusionBudget, uploadColorAtlas } from '../../src/ignite/sdk/gpu';
function context() {
  const data = { visible: false as boolean | number, ready: true };
  const gl = {
    DEPTH_TEST: 1,
    COLOR_WRITEMASK: 2,
    QUERY_RESULT_AVAILABLE: 3,
    MAX_TEXTURE_SIZE: 4,
    isContextLost: () => false,
    isEnabled: (n: number) => n === 1,
    getQuery: () => null,
    getParameter: (n: number) => (n === 2 ? [true, true, true, true] : n === 4 ? 4096 : 0),
    getQueryParameter: vi.fn((_: unknown, p: number) => (p === 3 ? data.ready : data.visible)),
    colorMask: vi.fn(),
    depthMask: vi.fn(),
    disable: vi.fn(),
    createQuery: () => ({}),
    beginQuery: vi.fn(),
    endQuery: vi.fn(),
    deleteQuery: vi.fn(),
    createTexture: () => ({}),
    deleteTexture: vi.fn(),
    bindTexture: vi.fn(),
    texParameteri: vi.fn(),
    texImage2D: vi.fn(),
    getExtension: () => null,
  };
  return { gl, ctx: gl as unknown as WebGL2RenderingContext, data };
}
it('hides after two completed negative samples and fails open on expiry or camera cuts', () => {
  const { ctx, data, gl } = context(),
    c = new OcclusionBudget(ctx, 1, 2),
    items = [{ id: 1, priority: 0, drawBounds: vi.fn() }];
  expect(c.test(0, items).size).toBe(0);
  expect(c.test(0, items).size).toBe(0);
  data.visible = 0;
  expect(c.test(0, items).has(1)).toBe(true);
  data.ready = false;
  gl.getQueryParameter.mockClear();
  c.test(0, items);
  c.test(0, items);
  expect(c.test(0, items).size).toBe(0);
  expect(gl.getQueryParameter).toHaveBeenCalledTimes(3);
  data.ready = true;
  c.test(0, items);
  expect(c.test(0, items).has(1)).toBe(true);
  expect(c.test(1, items).size).toBe(0);
  c.dispose();
  expect(c.test(1, items).size).toBe(0);
});
it('limits submissions, restores masks on exceptions and invalidates duplicates', () => {
  const { ctx, gl } = context(),
    c = new OcclusionBudget(ctx, 1);
  const items = [1, 2].map((id) => ({ id, priority: id, drawBounds: vi.fn() }));
  c.test(0, items);
  expect(items[1]!.drawBounds).toHaveBeenCalledOnce();
  expect(gl.beginQuery).toHaveBeenCalledOnce();
  expect(c.test(0, [items[0]!, items[0]!]).size).toBe(0);
  items[1]!.drawBounds.mockImplementation(() => {
    throw Error('draw');
  });
  expect(() => c.test(0, items)).toThrow('draw');
  expect(gl.endQuery).toHaveBeenCalledTimes(2);
  expect(gl.depthMask).toHaveBeenLastCalledWith(0);
  expect(gl.colorMask).toHaveBeenLastCalledWith(true, true, true, true);
});
it('reuses unchanged bounds but retests after a revision', () => {
  const { ctx } = context();
  const c = new OcclusionBudget(ctx, 1, 16);
  const items = [{ id: 1, priority: 1, drawBounds: vi.fn() }];
  for (let n = 0; n < 9; n++) expect(c.test(0, items).size).toBe(n < 2 ? 0 : 1);
  expect(items[0]!.drawBounds).toHaveBeenCalledTimes(2);
  expect(c.test(1, items).size).toBe(0);
  expect(items[0]!.drawBounds).toHaveBeenCalledTimes(3);
  c.dispose();
});
it('checks every mip and falls back without a compression extension', () => {
  const { gl, ctx } = context();
  const levels = [4, 2, 1].map((n) => ({
    rgba: new Uint8Array(4 * n * n),
    bc1: new Uint8Array(8),
  }));
  expect(() => uploadColorAtlas(ctx, 4, levels.slice(1))).toThrow();
  const texture = uploadColorAtlas(ctx, 4, levels);
  expect(texture.format).toBe('rgba8');
  expect(texture.bytes).toBe(84);
  expect(gl.texImage2D).toHaveBeenCalledTimes(3);
  texture.dispose();
  expect(gl.deleteTexture).toHaveBeenCalledOnce();
});
