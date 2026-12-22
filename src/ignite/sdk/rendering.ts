import * as T from 'three';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import type { Stage } from './graphics.js';
import type { Profiler } from './performance.js';
import { RenderGraph, type Pass, type Surface } from './render-graph.js';
export * from './render-graph.js';
export { Reflector };
export const presets = {
  potato: { ratio: 0.65, shadow: 0, lights: 1, particles: 80, effects: [] },
  low: { ratio: 0.85, shadow: 512, lights: 2, particles: 160, effects: ['fxaa'] },
  medium: { ratio: 1, shadow: 1024, lights: 4, particles: 500, effects: ['bloom', 'fxaa'] },
  high: { ratio: 1.5, shadow: 2048, lights: 6, particles: 1000, effects: ['ao', 'bloom', 'fxaa'] },
  ultra: {
    ratio: 2,
    shadow: 2048,
    lights: 8,
    particles: 2000,
    effects: ['ao', 'bloom', 'haze', 'fxaa'],
  },
  extreme: {
    ratio: 2,
    shadow: 4096,
    lights: 12,
    particles: 4000,
    effects: ['ao', 'ssr', 'bloom', 'haze', 'fxaa', 'sharpen'],
  },
} as const;
export type Preset = keyof typeof presets;
export const effects = [
  'ao',
  'ssr',
  'bloom',
  'haze',
  'focus',
  'fxaa',
  'sharpen',
  'grain',
  'vignette',
  'fringe',
  'outline',
] as const;
export type Effect = (typeof effects)[number];
export interface RenderSettings {
  effects: readonly Effect[];
  hdr?: boolean;
  maxBytes?: number;
  focus?: number;
  bloom?: number;
  intensity?: number;
  radius?: number;
  debugAO?: boolean;
}
const vertexShader = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
// The graph's color and depth surfaces have only level zero. Avoid implicit
// derivatives inside the variable-length WebGL2 FXAA and reflection searches.
// Keep a single final sample on both branches. ANGLE's D3D11 translator
// otherwise reports an uninitialized function return with explicit LOD.
const fxaa = FXAAShader.fragmentShader
  .replace('texture( tex2D, uv )', 'textureLod( tex2D, uv, 0.0 )')
  .replace(
    /if \( ShouldSkipPixel\( luminance \) \) \{\s*return Sample\( tex2D, uv \);\s*\}([\s\S]*?)return Sample\( tex2D, uv \);/,
    'if (!ShouldSkipPixel(luminance)) { $1 } return Sample( tex2D, uv );',
  );
const prelude = `
varying vec2 vUv;
uniform sampler2D tDiffuse,aux,depthMap;
uniform mat4 invProjection,projection,invView;
uniform vec2 pixel;
uniform float gain,radius,focus;
vec3 positionAt(vec2 uv) {
 vec4 h=invProjection*vec4(uv*2.-1.,textureLod(depthMap,uv,0.).r*2.-1.,1.);
 return h.xyz/h.w;
}
vec3 src(vec2 uv){return textureLod(tDiffuse,uv,0.).rgb;}
float luma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
void main(){
 vec2 uv=vUv;
 vec3 c=src(uv);
`;
const shaders = {
  ao: `
 vec3 p=positionAt(uv);
 vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(.000001));
 float sum=0.;
 for(int i=0;i<12;i++){
  float a=float(i)*2.39996;
  vec2 stepUV=vec2(cos(a),sin(a))*pixel*(3.+float(i)*2.)*clamp(8./-p.z,.4,3.)*radius;
  vec3 v=positionAt(uv+stepUV)-p;
  sum+=max(0.,dot(n,v)/max(length(v),.0001)-.12)*(1.-smoothstep(.0,radius,length(v)));
 }
 c=vec3(clamp(1.-gain*sum/8.,.45,1.));`,
  bilateral: `
 float center=positionAt(uv).z,total=0.,weight=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 tap=uv+vec2(float(x),float(y))*pixel*2.;
  float w=exp(-abs(positionAt(tap).z-center)*12.-.55*float(x*x+y*y));
  total+=w*texture2D(aux,tap).r;weight+=w;
 }
 c*=total/max(weight,.0001);`,
  highlights: `
 c=vec3(0.);
 for(int i=-4;i<=4;i++){
  vec3 t=src(uv+vec2(float(i)*pixel.x*2.,0.));
  c+=max(t-vec3(.86),vec3(0.))*(5.-abs(float(i)))/25.;
 }`,
  bloom: `for(int i=-4;i<=4;i++){
  c+=gain*texture2D(aux,uv+vec2(0.,float(i)*pixel.y*2.)).rgb*(5.-abs(float(i)))/25.;
 }`,
  ssr: `
 vec3 p=positionAt(uv);
 vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(.000001));
 // Horizontal receivers only. Misses retain the underlying PBR environment.
 if((mat3(invView)*n).y>.86&&p.z> -55.){
  vec3 incident=normalize(p);
  vec3 dir=reflect(incident,n);
  for(int i=1;i<=24;i++){
   vec3 q=p+dir*(.09*float(i)+.016*float(i*i));
   vec4 clip=projection*vec4(q,1.);
   if(clip.w<=0.)break;
   vec2 tap=clip.xy/clip.w*.5+.5;
   vec2 edge=min(tap,1.-tap);
   if(min(edge.x,edge.y)<=0.)break;
   float gap=positionAt(tap).z-q.z;
   if(gap>0.&&gap<.24){
    float fresnel=pow(1.-clamp(dot(n,-incident),0.,1.),3.);
    c=mix(c,src(tap),(.12+.48*fresnel)*smoothstep(0.,.12,min(edge.x,edge.y)));break;
   }
  }
 }`,
  haze: `
 vec3 p=positionAt(uv);
 vec3 eye=invView[3].xyz;
 vec3 ray=mat3(invView)*normalize(p);
 float distanceToSurface=min(length(p),65.);
 float scatter=0.;
 float jitter=fract(dot(gl_FragCoord.xy,vec2(.754877,.56984)));
 for(int i=0;i<8;i++){
   float h=eye.y+ray.y*distanceToSurface*(float(i)+jitter)/8.;
   scatter+=exp(-max(0.,h)*.48);
 }
 c=mix(c,vec3(.19,.28,.48),1.-exp(-scatter*distanceToSurface*.003));`,
  focus: `
 float coc=clamp(abs(-positionAt(uv).z-focus)*.25,0.,4.);
 for(int i=0;i<8;i++){
 float a=float(i)*.785398;
 c+=src(uv+vec2(cos(a),sin(a))*pixel*coc);
 }
 c/=9.;`,
  sharpen: `vec2 d=pixel; c=max(vec3(0.),c*1.4-.1*(src(uv+d*vec2(1.,0.))+src(uv-d*vec2(1.,0.))+src(uv+d*vec2(0.,1.))+src(uv-d*vec2(0.,1.))));`,
  grain: `c*=.96+.08*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));`,
  vignette: `c*=1.-.52*smoothstep(.22,.74,length(uv-.5));`,
  fringe: `vec2 offset=(uv-.5)*pixel*3.;c.r=src(uv+offset).r;c.b=src(uv-offset).b;`,
  outline: `float z=positionAt(uv).z;float edge=abs(dFdx(z))+abs(dFdy(z));c*=1.-.68*smoothstep(.05,.6,edge);`,
  output: '',
};
const budget = {
  scene: 7,
  ao: 1,
  bilateral: 0.6,
  ssr: 2,
  highlights: 0.6,
  bloom: 0.7,
  haze: 1,
  focus: 1,
  fxaa: 1,
  sharpen: 0.4,
  grain: 0.25,
  vignette: 0.25,
  fringe: 0.25,
  outline: 0.4,
  output: 0.5,
};
type Shader = keyof typeof shaders | 'fxaa';

/** Stage owns disposal. Rebuild only on settings, buffer size or context changes. */
export class AdvancedRenderer {
  private graph?: RenderGraph;
  private settings: RenderSettings;
  private quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial());
  private materials = new Map<Shader, T.ShaderMaterial>();
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  private size = new T.Vector2();
  private width = 0;
  private height = 0;
  private restore: () => void;
  private off: () => void;
  private closed = false;
  fallback?: string;
  get gpuMs() {
    return this.graph?.gpuMs;
  }
  get bytes() {
    return this.graph?.bytes ?? 0;
  }
  constructor(
    private stage: Stage,
    settings: RenderSettings,
    readonly profiler?: Profiler,
  ) {
    this.settings = { ...settings, effects: [...settings.effects] };
    this.quad.frustumCulled = false;
    this.quad.material.dispose();
    this.camera.position.z = 1;
    this.restore = stage.present(() => this.draw());
    const reset = (e: Event) => {
      this.reset();
      if (e.type === 'webglcontextlost') {
        this.quad.geometry.dispose();
        for (const m of this.materials.values()) m.dispose();
      }
    };
    stage.canvas.addEventListener('webglcontextlost', reset);
    stage.canvas.addEventListener('webglcontextrestored', reset);
    this.off = () => {
      stage.canvas.removeEventListener('webglcontextlost', reset);
      stage.canvas.removeEventListener('webglcontextrestored', reset);
    };
    stage.defer(() => this.dispose());
  }
  configure(settings: RenderSettings) {
    if (this.closed) throw Error('Renderer disposed');
    const old = this.settings;
    const rebuild =
      old.hdr !== settings.hdr ||
      old.maxBytes !== settings.maxBytes ||
      old.debugAO !== settings.debugAO ||
      effects.some((id) => old.effects.includes(id) !== settings.effects.includes(id));
    this.settings = { ...settings, effects: [...settings.effects] };
    if (rebuild || this.fallback) this.reset();
  }
  private reset() {
    this.graph?.dispose();
    for (const m of this.materials.values()) {
      m.uniforms.tDiffuse!.value = m.uniforms.depthMap!.value = m.uniforms.aux!.value = null;
    }
    this.graph = undefined;
    this.fallback = undefined;
    this.width = 0;
  }
  private shader(name: Shader) {
    let material = this.materials.get(name);
    if (!material) {
      const fragmentShader =
        name === 'fxaa'
          ? fxaa
          : prelude +
            shaders[name] +
            '\n gl_FragColor=vec4(c,1.);\n' +
            (name === 'output'
              ? '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'
              : '') +
            '}';
      material = new T.ShaderMaterial({
        name: 'IGNITE ' + name,
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        toneMapped: name === 'output',
        uniforms: {
          tDiffuse: { value: null },
          depthMap: { value: null },
          aux: { value: null },
          pixel: { value: new T.Vector2() },
          resolution: { value: new T.Vector2() },
          projection: { value: null },
          invProjection: { value: null },
          invView: { value: null },
          gain: { value: 1 },
          focus: { value: 10 },
          radius: { value: 1 },
        },
      });
      this.materials.set(name, material);
    }
    return material;
  }
  private build() {
    const { scene, camera, renderer: r } = this.stage,
      s = this.settings;
    const color: Surface = { format: s.hdr === false ? 'rgba8' : 'rgba16f', scale: 1 };
    const passes: Pass[] = [
      {
        name: 'scene',
        reads: [],
        target: { ...color, depth: true },
        budget: budget.scene,
        draw: () => r.render(scene, camera),
      },
    ];
    let prev = 'scene';
    const add = (name: Shader, aux?: string, target: Surface = color) => {
      const m = this.shader(name);
      const source = prev;
      passes.push({
        name,
        budget: budget[name],
        reads: [source, 'scene', aux ?? source],
        target: name === 'output' ? undefined : target,
        draw: (inputs) => {
          const s = this.settings;
          const u = m.uniforms;
          u.tDiffuse!.value = inputs[0]!.texture;
          u.depthMap!.value = inputs[1]!.depthTexture;
          u.aux!.value = inputs[2]!.texture;
          u.resolution!.value.set(1 / this.width, 1 / this.height);
          u.pixel!.value.copy(u.resolution!.value);
          u.projection!.value = camera.projectionMatrix;
          u.invProjection!.value = camera.projectionMatrixInverse;
          u.invView!.value = camera.matrixWorld;
          u.gain!.value = name === 'ao' ? (s.intensity ?? 1.4) : (s.bloom ?? 0.35);
          u.radius!.value = s.radius ?? 1;
          u.focus!.value = s.focus ?? 10;
          this.quad.material = m;
          r.render(this.quad, this.camera);
        },
      });
      return name;
    };
    for (const name of effects)
      if (s.effects.includes(name)) {
        if (name === 'ao') {
          add('ao', undefined, { scale: 0.5, format: 'rgba8' });
          if (s.debugAO) {
            prev = 'ao';
            break;
          }
          prev = add('bilateral', 'ao');
        } else if (name === 'bloom') {
          add('highlights', undefined, { ...color, scale: 0.5 });
          prev = add('bloom', 'highlights');
        } else prev = add(name);
      }
    add('output');
    return new RenderGraph(r, passes, 'output', this.profiler, s.maxBytes);
  }
  private draw() {
    const { renderer: r, scene, camera } = this.stage;
    r.getDrawingBufferSize(this.size);
    if (this.width !== this.size.x || this.height !== this.size.y) {
      this.reset();
      this.width = this.size.x;
      this.height = this.size.y;
      if (this.settings.effects.length) {
        try {
          this.graph = this.build();
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          this.fallback = error.message;
        }
      }
    }
    if (this.graph) this.graph.execute();
    else r.render(scene, camera);
  }
  dispose() {
    if (this.closed) return;
    this.closed = true;
    this.restore();
    this.off();
    this.reset();
    this.quad.geometry.dispose();
    for (const m of this.materials.values()) m.dispose();
    this.materials.clear();
  }
}
/** Blend authored or baked SH samples at one observer, in linear radiance units. */
export class IrradianceField {
  readonly light = new T.LightProbe();
  private last = new T.Vector3(Infinity, Infinity, Infinity);
  constructor(
    readonly probes: readonly { position: T.Vector3; sh: T.SphericalHarmonics3; range: number }[],
  ) {
    if (
      !probes.length ||
      probes.length > 128 ||
      probes.some((p) => !(p.range > 0 && Number.isFinite(p.range)))
    )
      throw RangeError('Probe coverage');
  }
  sample(observer: T.Vector3, force = false) {
    if (!force && this.last.distanceToSquared(observer) < 0.0025) return false;
    this.last.copy(observer);
    this.light.sh.zero();
    let total = 0;
    for (const probe of this.probes) {
      const fade = Math.max(
        0,
        1 - probe.position.distanceToSquared(observer) / (probe.range * probe.range),
      );
      const weight = fade * fade;
      this.light.sh.addScaledSH(probe.sh, weight);
      total += weight;
    }
    this.light.sh.scale(1 / Math.max(1, total));
    return true;
  }
}

/** Update only on request, never read pixels back. Exclude all receiving surfaces. */
export class LocalReflection {
  private cube: T.WebGLCubeRenderTarget;
  private camera: T.CubeCamera;
  private dirty = true;
  private scope = new AbortController();
  private closed = false;
  constructor(
    private stage: Stage,
    readonly receivers: readonly T.MeshPhysicalMaterial[],
    size = 128,
    private profile?: Profiler,
  ) {
    if (![64, 128, 256, 512].includes(size)) throw RangeError('Reflection probe resolution');
    this.cube = new T.WebGLCubeRenderTarget(size, {
      type: stage.renderer.extensions.has('EXT_color_buffer_float')
        ? T.HalfFloatType
        : T.UnsignedByteType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    this.camera = new T.CubeCamera(0.1, 140, this.cube);
    stage.canvas.addEventListener(
      'webglcontextlost',
      () => {
        this.clear();
        this.cube.dispose();
        this.dirty = true;
      },
      { signal: this.scope.signal },
    );
    stage.defer(() => this.dispose());
  }
  invalidate() {
    this.dirty = true;
  }
  private clear() {
    for (const m of this.receivers)
      if (m.envMap === this.cube.texture) {
        m.envMap = null;
        m.needsUpdate = true;
      }
  }
  capture(position: T.Vector3, exclude: readonly T.Object3D[]) {
    if (this.closed || !this.dirty || this.stage.renderer.getContext().isContextLost())
      return false;
    const start = performance.now();
    const visibility = exclude.map((obj) => obj.visible);
    for (const object of exclude) object.visible = false;
    try {
      this.camera.position.copy(position);
      this.camera.update(this.stage.renderer, this.stage.scene);
      for (const m of this.receivers) {
        m.envMap = this.cube.texture;
        m.needsUpdate = true;
      }
      this.dirty = false;
      this.profile?.record('pass.probe', performance.now() - start);
      return true;
    } finally {
      exclude.forEach((obj, i) => (obj.visible = visibility[i]!));
    }
  }
  dispose() {
    if (this.closed) return;
    this.closed = true;
    this.scope.abort();
    this.clear();
    this.cube.dispose();
  }
}
