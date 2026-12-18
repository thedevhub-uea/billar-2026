// TS 6.0 declares GPUDevice but omits these browser constant namespaces.
declare const GPUBufferUsage: Record<'STORAGE' | 'COPY_DST' | 'COPY_SRC' | 'MAP_READ', number>;
declare const GPUMapMode: { readonly READ: number };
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
/** Experimental single dispatch for interleaved [x,y,z,1,vx,vy,vz,0] particles.
 * Readback is for parity checks, not the Stage's real-time render path.
 */
export async function integrate(
  data: Float32Array,
  dt: number,
  backend: 'auto' | 'cpu' | 'gpu' = 'auto',
) {
  if (
    !data.length ||
    data.length % 8 ||
    data.length > 8 * 262144 ||
    !data.every(Number.isFinite) ||
    !Number.isFinite(dt) ||
    dt < 0 ||
    dt > 1
  )
    throw RangeError('Particle buffer');
  const out = new Float32Array(data);
  if (backend !== 'cpu' && typeof navigator !== 'undefined' && navigator.gpu) {
    let device: GPUDevice | undefined;
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) throw Error('Missing GPU adapter');
      device = await adapter.requestDevice();
      const size = out.byteLength;
      const storage = device.createBuffer({
        size,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC,
      });
      const readback = device.createBuffer({
        size,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      });
      device.queue.writeBuffer(storage, 0, out);
      const module = device.createShaderModule({
        code: `
    struct Particle { position:vec4f, velocity:vec4f }
    @group(0) @binding(0) var<storage, read_write> particles:array<Particle>;
    override dt:f32;
    @compute @workgroup_size(64)
    fn step(@builtin(global_invocation_id) id:vec3u){
     let i=id.x;
     if(i>=arrayLength(&particles)){return;}
     let p=particles[i];
     particles[i].position=vec4f(p.position.xyz+p.velocity.xyz*dt,p.position.w);
    }`,
      });
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module, entryPoint: 'step', constants: { dt } },
      });
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: storage } }],
      });
      const encoder = device.createCommandEncoder(),
        pass = encoder.beginComputePass();
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, group);
      pass.dispatchWorkgroups(Math.ceil(data.length / 512));
      pass.end();
      encoder.copyBufferToBuffer(storage, 0, readback, 0, size);
      device.queue.submit([encoder.finish()]);
      await readback.mapAsync(GPUMapMode.READ);
      out.set(new Float32Array(readback.getMappedRange()));
      readback.unmap();
      return { backend: 'gpu', out };
    } catch (error) {
      if (backend === 'gpu') throw error;
    } finally {
      device?.destroy();
    }
  }
  if (backend === 'gpu') throw Error('GPU compute unavailable');
  for (let i = 0; i < out.length; i += 8)
    for (let k = i; k < i + 3; k++) out[k] = out[k]! + dt * out[k + 4]!;
  return { backend: 'cpu', out };
}
