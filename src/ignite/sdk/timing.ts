import type { Resolution, Stage } from './graphics.js';

/** Discard all outstanding samples when the GPU clock changes. */
export function adaptive(stage: Stage, control: Resolution) {
  const gl = stage.renderer.getContext() as WebGL2RenderingContext;
  let ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!ext) return;
  const pending: { query: WebGLQuery; cpu: number }[] = [];
  let start = 0,
    query: WebGLQuery | null = null,
    scale = control.scale;
  const reset = () => {
    for (const p of pending) gl.deleteQuery(p.query);
    pending.length = 0;
  };
  const lost = () => {
    pending.length = 0;
    query = null;
  };
  const restored = () => {
    ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  };
  stage.canvas.addEventListener('webglcontextrestored', restored);
  stage.canvas.addEventListener('webglcontextlost', lost);
  const cancel = stage.errors.on(() => {
    if (query && ext && !gl.isContextLost()) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      gl.deleteQuery(query);
    }
    query = null;
    reset();
  });
  const before = stage.on('input', () => {
    if (!ext) return;
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) reset();
    while (pending.length && gl.getQueryParameter(pending[0]!.query, gl.QUERY_RESULT_AVAILABLE)) {
      const p = pending.shift()!,
        ms = gl.getQueryParameter(p.query, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(p.query);
      if (control.sample(ms, p.cpu) !== scale) stage.setScale((scale = control.scale));
    }
    start = performance.now();
    if (pending.length < 4) {
      query = gl.createQuery();
      if (query) gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
    }
  });
  const after = stage.on('maintenance', () => {
    if (query) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push({ query, cpu: performance.now() - start });
      query = null;
    }
  });
  stage.defer(() => {
    cancel();
    before();
    after();
    stage.canvas.removeEventListener('webglcontextlost', lost);
    stage.canvas.removeEventListener('webglcontextrestored', restored);
    if (query) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      gl.deleteQuery(query);
    }
    reset();
  });
  return control;
}
