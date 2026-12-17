import type { View } from './render.ts';
import { textileConfig as s } from '../fiber-settings.ts';
import { config } from '../config.ts';

type GpuFrame = { ms: number; pending: number; complete: boolean; valid: boolean };
export class Meter {
  gl: WebGL2RenderingContext;
  ext;
  pending: { query: WebGLQuery; frame: GpuFrame }[] = [];
  private frame: GpuFrame = { ms: 0, pending: 0, complete: false, valid: false };
  gpuBatch = 0;
  freshGpu = 0;
  rendered = 0;
  renderCPU = 0;
  simCPU = 0;
  cpu = 0;
  gpu = 0;
  frames = 0;
  elapsed = 0;
  fps = 0;
  ms = 0;
  name = '';
  constructor(public view: View) {
    const gl = (this.gl = view.renderer.getContext() as WebGL2RenderingContext);
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    this.name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'Adaptador no disponible';
  }
  dispose() {
    for (const { query } of this.pending) this.gl.deleteQuery(query);
    this.pending.length = 0;
  }
  begin() {
    this.freshGpu = 0;
    const { gl, ext, pending } = this;
    if (!ext) return;
    while (pending.length && gl.getQueryParameter(pending[0]!.query, gl.QUERY_RESULT_AVAILABLE)) {
      const { query, frame } = pending.shift()!;
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        frame.valid = false;
        for (const entry of pending) entry.frame.valid = false;
      } else {
        this.gpuBatch = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        frame.ms += this.gpuBatch;
      }
      frame.pending--;
      if (frame.valid && frame.complete && frame.pending === 0) this.freshGpu = this.gpu = frame.ms;
      gl.deleteQuery(query);
    }
    if (!this.view.post.pending) this.frame = { ms: 0, pending: 0, complete: false, valid: true };
    if (pending.length < 6) {
      const q = gl.createQuery();
      if (q) {
        gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
        return q;
      }
    }
  }
  end(query: WebGLQuery | undefined, cpu: number, dt: number) {
    if (query) {
      this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
      this.frame.pending++;
      this.pending.push({ query, frame: this.frame });
    } else this.frame.valid = false;
    this.elapsed += dt;
    if (this.view.post.pending) return;
    this.frame.complete = true;
    this.rendered = this.view.fibers.stats.drawn;
    this.renderCPU = Math.max(0, cpu - this.simCPU);
    this.cpu = this.cpu * 0.92 + cpu * 0.08;
    this.frames++;
    if (this.elapsed > 0.45) {
      this.fps = this.frames / this.elapsed;
      this.ms = 1000 / this.fps;
      this.elapsed = this.frames = 0;
    }
  }
  fiberValues() {
    const { world: w, fibers } = this.view;
    const a = fibers.stats,
      field = w.cloth,
      measured = field.measure(w.time);
    const n = (v: number) => v.toLocaleString('es-ES', { maximumFractionDigits: 0 });
    const tex = s.mode === 'Texture Only';
    return [
      ['Modo', s.mode],
      ['Instancias dibujadas', n(a.drawn)],
      ['Última imagen terminada', n(this.rendered)],
      ['Previstas en cámara', n(a.submitted)],
      ['Candidatas en la mesa', n(a.represented)],
      ['Tras recortes ≈', n(a.expected)],
      ['Cobertura ≈', a.coverage.toFixed(2) + ' % · ' + a.area.toFixed(4) + ' m²'],
      ['Tiles con fibras · visibles', n(a.tiles) + ' · ' + n(a.visibleTiles)],
      ['Alta resolución', n(a.high) + ' tiles'],
      ['Densidad solicitada', tex ? '—' : s.density + ' f/mm²'],
      ['Media en la mesa ≈', a.density.toFixed(4) + ' f/mm²'],
      [
        'LOD · alcance',
        tex ? '—' : (s.lod ? 'Sí' : 'No') + ' · ' + (s.unlimited ? 'Ilimitado' : s.distance + ' m'),
      ],
      ['GPU textil ≈', ((field.data.byteLength + fibers.bytes) / 1048576).toFixed(2) + ' MiB'],
      ['Plan y preparación CPU', (a.planMs + a.uploadMs).toFixed(2) + ' ms'],
      ['Muestreo CPU', field.cost.toFixed(2) + ' ms'],
      ['Física CPU', this.simCPU.toFixed(2) + ' ms'],
      ['Render CPU · envío', this.renderCPU.toFixed(2) + ' ms'],
      ['GPU · última tanda', this.gpuBatch ? this.gpuBatch.toFixed(2) + ' ms' : 'No disponible'],
      ['GPU · imagen completa', this.gpu ? this.gpu.toFixed(2) + ' ms' : 'No disponible'],
      ['Intervalo medio', this.ms ? this.ms.toFixed(2) + ' ms' : '—'],
      ['Tiempo simulado', w.time.toFixed(3) + ' s'],
      ['Bolas apoyadas', a.contact],
      ['Regiones con huella', field.trail.size],
      ['Celdas afectadas', n(field.active.size)],
      ['Celdas en recuperación', n(measured.recovering)],
      ['Inclinación residual máx.', (100 * measured.lean).toFixed(1) + ' %'],
      ['Compresión histórica máx.', (100 * measured.peak).toFixed(1) + ' %'],
      ['Vel. relativa máx. al centro', a.relativeSpeed.toFixed(4) + ' m/s'],
      ['Tiempo de relajación', field.tau.toFixed(3) + ' s'],
      ['Muestreo · pasos base', field.settings.hz + ' · ' + w.hz + ' Hz'],
    ];
  }
  values() {
    const { world: w, renderer: r, post, rig, particles, fibers } = this.view;
    const info = r.info,
      t = post.target,
      b = w.balls[rig.subject]!;
    const mib =
      (t.width *
        t.height *
        (t.texture.type === 1016 ? 12 : 8) *
        (1 + t.samples + (post.accum ? 1 : 0)) +
        w.cloth.data.byteLength +
        fibers.bytes) /
      1048576;
    return [
      ['WebGL 2', config.profile],
      ['Resolución', t.width + ' × ' + t.height],
      ['MSAA · sombras', t.samples + '× · ' + this.view.studio.sun.shadow.mapSize.x + ' px'],
      ['FPS · intervalo', this.fps.toFixed(1) + ' · ' + this.ms.toFixed(2) + ' ms'],
      ['CPU · envío', this.cpu.toFixed(2) + ' ms'],
      ['GPU', this.gpu ? this.gpu.toFixed(2) + ' ms' : 'No disponible'],
      ['Draw calls', info.render.calls],
      ['Triángulos', info.render.triangles.toLocaleString('es')],
      ['Búferes + paño ≈', mib.toFixed(1) + ' MiB'],
      ['Texturas · geometrías', info.memory.textures + ' · ' + info.memory.geometries],
      ...this.fiberValues(),
      ['Partículas', particles.drops.length],
      ['Bolas · subpasos', w.live.length + ' · ' + w.steps],
      ['Frecuencia · iter. base', w.hz + ' Hz · ' + w.iterations],
      ['Modos de las redes', '6 × 19'],
      ['Contactos recientes', w.events.filter((e) => w.time - e.time < 0.72).length],
      ['Energía cinética', w.energy.toFixed(5) + ' J'],
      ['Último impulso', (w.events.at(-1)?.impulse ?? 0).toFixed(4) + ' N·s'],
      ['Cargas de las cestas', w.nets.map((n) => n.load).join(' / ')],
      [
        'Flecha máxima activa',
        (Math.max(...w.nets.map((n) => -n.offset.y)) * 1000).toFixed(2) + ' mm',
      ],
      ['Rapidez', b.v.length().toFixed(4) + ' m/s'],
      ['Giro', b.w.length().toFixed(2) + ' rad/s'],
      ['Deslizamiento', b.slip.toFixed(4) + ' m/s'],
    ];
  }
}
