import { describe, expect, it } from 'vitest';
import {
  CINEMATIC_ZOOM,
  blendView,
  cinematicView,
  cinematicZoom,
  clampView,
  fitOrthoToTable,
  orthoWorldPerPixel,
  screenToTable,
  tableToScreen,
} from '../../src/cameras/camera-math';

const W = 2.24;
const H = 1.12;
const MARGIN = 0.24;

describe('fitOrthoToTable', () => {
  it('shows the whole table plus margin, centred, in a wide window', () => {
    const f = fitOrthoToTable(W, H, MARGIN, 16 / 9);
    expect(f.right).toBeCloseTo(-f.left);
    expect(f.top).toBeCloseTo(-f.bottom);
    expect(f.right).toBeGreaterThanOrEqual(W / 2 + MARGIN - 1e-9);
    expect(f.top).toBeGreaterThanOrEqual(H / 2 + MARGIN - 1e-9);
  });

  it('never distorts: the frustum has the aspect ratio of the window', () => {
    for (const aspect of [0.5, 1, 4 / 3, 16 / 9, 3]) {
      const f = fitOrthoToTable(W, H, MARGIN, aspect);
      expect((f.right - f.left) / (f.top - f.bottom)).toBeCloseTo(aspect);
      // ...and the table always fits.
      expect(f.right).toBeGreaterThanOrEqual(W / 2 + MARGIN - 1e-9);
      expect(f.top).toBeGreaterThanOrEqual(H / 2 + MARGIN - 1e-9);
    }
  });

  it('survives a zero or broken aspect ratio', () => {
    const f = fitOrthoToTable(W, H, MARGIN, 0);
    expect(Number.isFinite(f.right) && Number.isFinite(f.top)).toBe(true);
  });
});

describe('screenToTable (mouse → table)', () => {
  const frustum = fitOrthoToTable(W, H, MARGIN, 2);
  const full = { x: 0, z: 0, zoom: 1 };

  it('maps the canvas centre to the table centre', () => {
    const p = screenToTable(400, 200, 800, 400, frustum, full);
    expect(p.x).toBeCloseTo(0);
    expect(p.z).toBeCloseTo(0);
  });

  it('maps right to +x and down to +z', () => {
    const p = screenToTable(800, 400, 800, 400, frustum, full);
    expect(p.x).toBeCloseTo(frustum.right);
    expect(p.z).toBeCloseTo(-frustum.bottom);
    const q = screenToTable(0, 0, 800, 400, frustum, full);
    expect(q.x).toBeCloseTo(frustum.left);
    expect(q.z).toBeCloseTo(-frustum.top);
  });

  it('accounts for the cinematic zoom and pan', () => {
    const view = { x: 0.5, z: -0.2, zoom: 2 };
    const centre = screenToTable(400, 200, 800, 400, frustum, view);
    expect(centre.x).toBeCloseTo(0.5);
    expect(centre.z).toBeCloseTo(-0.2);
    const edge = screenToTable(800, 200, 800, 400, frustum, view);
    expect(edge.x).toBeCloseTo(0.5 + frustum.right / 2);
  });

  it('is the inverse of tableToScreen', () => {
    const view = { x: 0.3, z: 0.1, zoom: 1.7 };
    for (const p of [
      { x: 0, z: 0 },
      { x: -1, z: 0.4 },
      { x: 0.9, z: -0.5 },
    ]) {
      const s = tableToScreen(p, 1024, 600, frustum, view);
      const back = screenToTable(s.x, s.y, 1024, 600, frustum, view);
      expect(back.x).toBeCloseTo(p.x);
      expect(back.z).toBeCloseTo(p.z);
    }
  });
});

describe('cinematic framing', () => {
  const frustum = fitOrthoToTable(W, H, MARGIN, 16 / 9);

  it('zooms more the more intense the moment', () => {
    expect(cinematicZoom(0)).toBeCloseTo(CINEMATIC_ZOOM.min);
    expect(cinematicZoom(1)).toBeCloseTo(CINEMATIC_ZOOM.max);
    expect(cinematicZoom(0.5)).toBeGreaterThan(cinematicZoom(0.2));
  });

  it('zooms out enough to keep several pockets on screen', () => {
    const tight = cinematicZoom(1, 0, frustum);
    const wide = cinematicZoom(1, 0.5, frustum);
    expect(wide).toBeLessThan(tight);
    expect(wide).toBeGreaterThanOrEqual(1);
    const halfH = (frustum.top - frustum.bottom) / 2 / wide;
    expect(halfH).toBeGreaterThanOrEqual(0.5);
    // Too far apart to zoom at all: stays at the full table.
    expect(cinematicZoom(1, 5, frustum)).toBe(1);
  });

  it('never looks beyond the normal framing, even on a corner pocket', () => {
    const view = cinematicView({ x: W / 2, z: H / 2 }, 1, frustum);
    const halfW = (frustum.right - frustum.left) / 2 / view.zoom;
    const halfH = (frustum.top - frustum.bottom) / 2 / view.zoom;
    expect(view.x + halfW).toBeLessThanOrEqual(frustum.right + 1e-9);
    expect(view.z + halfH).toBeLessThanOrEqual(frustum.top + 1e-9);
  });

  it('keeps every in-between view inside the framing too', () => {
    const target = cinematicView({ x: -W / 2, z: -H / 2 }, 0.8, frustum);
    for (let w = 0; w <= 1; w += 0.1) {
      const v = blendView(target, w);
      const halfW = (frustum.right - frustum.left) / 2 / v.zoom;
      const halfH = (frustum.top - frustum.bottom) / 2 / v.zoom;
      expect(v.x - halfW).toBeGreaterThanOrEqual(frustum.left - 1e-9);
      expect(v.z - halfH).toBeGreaterThanOrEqual(frustum.bottom - 1e-9);
    }
    const start = blendView(target, 0);
    expect(start.x).toBeCloseTo(0);
    expect(start.z).toBeCloseTo(0);
    expect(start.zoom).toBe(1);
  });

  it('does not move the centre at zoom 1', () => {
    expect(clampView({ x: 0.7, z: 0.3 }, 1, frustum)).toEqual({ x: 0, z: 0 });
  });

  it('gives the pixel size of the current zoom', () => {
    const one = orthoWorldPerPixel(frustum, 1, 600);
    expect(orthoWorldPerPixel(frustum, 2, 600)).toBeCloseTo(one / 2);
  });
});

describe('cinematic framing within the table', () => {
  const frustum = fitOrthoToTable(W, H, MARGIN + 0.06, 16 / 9);
  const table = { halfW: W / 2 + MARGIN, halfH: H / 2 + MARGIN };

  it('stays on the table and its rails near a side pocket', () => {
    const view = cinematicView({ x: 0, z: H / 2 }, 0.6, frustum, undefined, table);
    const halfH = (frustum.top - frustum.bottom) / 2 / view.zoom;
    expect(view.z + halfH).toBeLessThanOrEqual(table.halfH + 1e-9);
  });

  it('centres when the zoomed view is still wider than the table', () => {
    const wide = fitOrthoToTable(W, H, MARGIN, 4);
    const c = clampView({ x: 1, z: 0 }, 1.2, wide, table);
    expect(c.x).toBe(0);
  });
});
