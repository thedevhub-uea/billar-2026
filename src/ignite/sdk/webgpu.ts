/** Optional native Three path. Load this entry independently of the WebGL Stage. */
export async function createRenderer(
  canvas: HTMLCanvasElement,
  backend: 'auto' | 'webgl2' | 'webgpu' = 'auto',
) {
  if (backend !== 'webgl2' && 'gpu' in navigator) {
    const { WebGPURenderer } = await import('three/webgpu');
    const renderer = new WebGPURenderer({ canvas, antialias: true });
    try {
      await renderer.init();
      const native = 'isWebGPUBackend' in renderer.backend;
      if (backend === 'webgpu' && !native) throw Error('Native WebGPU unavailable');
      return { renderer, backend: native ? 'webgpu' : 'webgl2' };
    } catch (error) {
      renderer.dispose();
      if (backend === 'webgpu') throw error;
    }
  }
  if (backend === 'webgpu') throw Error('WebGPU unavailable');
  const { WebGLRenderer } = await import('three');
  return { renderer: new WebGLRenderer({ canvas, antialias: true }), backend: 'webgl2' };
}
