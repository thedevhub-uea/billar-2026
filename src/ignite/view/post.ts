import * as T from 'three';
import { config } from '../config.ts';
import type { World } from '../sim/world.ts';
import type { Fibers } from './fibers.ts';
import { textileConfig } from '../fiber-settings.ts';
import type { Rig } from './camera.ts';
const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
// Trace short light rays through the depth of real strands. This approximates
// mutual occlusion on the front layer, including the currently bent profiles.
const microShadow = /* glsl */ `
varying vec2 v;
uniform sampler2D depth;
uniform mat4 invViewProjection,viewProjection;
uniform float near,far;
uniform vec4 micro;
float distanceAt(vec2 uv){
 float d=texture2D(depth,uv).x;
 return near*far/(far-d*(far-near));
}
float fiberVisibility(){
 if(micro.z<.5)return 1.;
 float z=distanceAt(v);
 float px=z*micro.w;
 float strength=1.-smoothstep(.75,2.4,px/micro.y);
 if(strength<=0.||z>.8)return 1.;
 vec4 world=invViewProjection*vec4(v*2.-1.,texture2D(depth,v).x*2.-1.,1.);
 vec3 p=world.xyz/world.w;
 if(p.y<-.00001||p.y>.73*micro.x||abs(p.x)>1.27||abs(p.z)>.635)return 1.;
 // Offset the receiver by a fraction of a fibre radius to limit self-intersections.
 float bias=max(micro.y*.24,1.05*px);
 float occlusion=0.;
 for(int i=0;i<12;i++){
 if(float(i)>=micro.z)break;
 float t=(float(i)+.5)/micro.z;
 vec3 light=(i%3)==1?vec3(.735,.55,.398):vec3(-.413,.809,-.416);
 vec2 spread=vec2(cos(float(i)*2.39996),sin(float(i)*2.39996));
 light.xz+=.18*spread;
 vec3 test=p+light*(.018+.52*t*t)*micro.x;
 vec4 q=viewProjection*vec4(test,1.);
 vec2 uv=q.xy/q.w*.5+.5;
 if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))continue;
 float dz=q.w-distanceAt(uv);
 float hit=smoothstep(bias,2.6*bias,dz)*(1.-smoothstep(.45*micro.x,1.55*micro.x,dz));
 occlusion+=hit;
 }
 return 1.-.6*strength*occlusion/micro.z;
}
`;
const fs =
  microShadow +
  /* glsl */ `
uniform sampler2D frame;
uniform vec3 centers[16],linear[16],angular[16];
uniform vec2 size;
uniform float gain,focal,focus,fStop,blur;
uniform bool dof;
uniform int view;
float coc(float z){
 return min(32.,size.x/0.036*focal*focal*abs(focus-z)/max(.000001,z*fStop*max(.007,focus-focal)));
}
vec3 film(vec3 x){
 // Neutral photographic shoulder, preserving saturated pigments below diffuse white.
 x=max(x-.006,vec3(0.));
 float peak=max(x.r,max(x.g,x.b));
 if(peak>.72){
 float s=1.-.0784/(peak-.44);
 x*=s/peak;x=mix(x,vec3(s),1.-1./(1.+.19*(peak-s)));
 }
 return x;
}
void main(){
 vec3 c=texture2D(frame,v).rgb;
 if(view==4)c=vec3(1.-exp(-distanceAt(v)*.75/max(.001,focus)));
 if(dof){
 float z=distanceAt(v),r=coc(z);
 if(r>1.){
 float tot=1.;
 for(int i=0;i<32;i++){
 float a=float(i)*2.399963;
 vec2 p=v+vec2(cos(a),sin(a))*r*.5*sqrt((float(i)+.5)/32.)/size;
 float nz=distanceAt(p);
 float w=nz<z*.92?smoothstep(0.,r,coc(nz)):1.;
 c+=texture2D(frame,p).rgb*w;tot+=w;
 }
 c/=tot;
 }
 }
 if(blur>0.){
 // Approximate a short shutter from the surface velocity v + omega cross r.
 vec4 h=invViewProjection*vec4(v*2.-1.,texture2D(depth,v).x*2.-1.,1.);
 vec3 p=h.xyz/h.w;
 for(int i=0;i<16;i++){
 vec3 r=p-centers[i];
 if(dot(r,r)>.000824)continue;
 vec3 speed=linear[i]+cross(angular[i],r);
 vec4 tail=viewProjection*vec4(p-speed*blur,1.);
 vec2 offset=(tail.xy/tail.w+1.)*.5-v;
 float pixels=length(offset*size);
 if(pixels<.75)break;
 offset*=min(1.,60./pixels);
 vec3 total=c;
 float weight=1.;
 float z=distanceAt(v);
 for(int j=1;j<=12;j++){
 vec2 uv=v+offset*(float(j)/12.-.54);
 float w=smoothstep(z-.021,z-.003,distanceAt(uv));
 total+=texture2D(frame,uv).rgb*w;weight+=w;
 }
 c=total/weight;break;
 }
 }
 if(micro.z>.5){
 float amount=dof?1.-smoothstep(1.,5.,coc(distanceAt(v))):1.;
 c*=mix(1.,fiberVisibility(),amount);
 }
 if(view==0||view>=5){
 vec2 a=(v-.5)*vec2(1.13,1.);
 c=film(c*gain*(1.-dot(a,a)*.55));
 }
 c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
 float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 gl_FragColor=vec4(c+(noise-.5)*.006,1.);
}
`;
// Low-discrepancy sequence for pixel and lens integration.
function halton(n: number, b: number) {
  let f = 1,
    x = 0;
  while (n) {
    f /= b;
    x += f * (n % b);
    n = Math.floor(n / b);
  }
  return x;
}
export class Post {
  target: T.WebGLRenderTarget;
  quad: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  cam = new T.Camera();
  accum?: T.WebGLRenderTarget;
  blend = new T.ShaderMaterial({
    vertexShader: vs,
    fragmentShader:
      microShadow +
      'uniform sampler2D current;uniform float weight;void main(){gl_FragColor=vec4(texture2D(current,v).rgb*fiberVisibility(),weight);}',
    uniforms: { current: { value: null }, weight: { value: 1 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  count = 0;
  max = 48;
  warnings: string[] = [];
  sampleCounts: number[] = [];
  maxSize = 0;
  constructor(
    public renderer: T.WebGLRenderer,
    public rig: Rig,
    public world: World,
  ) {
    const hdr = renderer.extensions.has('EXT_color_buffer_float');
    const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
    if (!hdr) this.warnings.push('Sin búfer HDR. Se usa RGBA8.');
    const gl = renderer.getContext() as WebGL2RenderingContext;
    this.maxSize = Math.min(
      renderer.capabilities.maxTextureSize,
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
    );
    const depthSamples: number[] = Array.from(
      gl.getInternalformatParameter(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, gl.SAMPLES) ?? [],
    );
    const colorSamples: number[] = Array.from(
      gl.getInternalformatParameter(gl.RENDERBUFFER, hdr ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES) ?? [],
    );
    this.sampleCounts = colorSamples.filter((x) => depthSamples.includes(x));
    this.target = new T.WebGLRenderTarget(1, 1, { type, depthTexture: new T.DepthTexture(1, 1) });
    this.quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: {
          frame: { value: this.target.texture },
          micro: { value: new T.Vector4() },
          depth: { value: this.target.depthTexture },
          size: { value: new T.Vector2() },
          gain: { value: 1 },
          focal: { value: 0 },
          focus: { value: 1 },
          fStop: { value: 0 },
          near: { value: 0 },
          far: { value: 0 },
          dof: { value: false },
          view: { value: 0 },
          blur: { value: 0 },
          centers: { value: world.balls.map(() => new T.Vector3()) },
          linear: { value: world.balls.map((b) => b.v) },
          angular: { value: world.balls.map((b) => b.w) },
          invViewProjection: { value: new T.Matrix4() },
          viewProjection: { value: new T.Matrix4() },
        },
        vertexShader: vs,
        fragmentShader: fs,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.quad.frustumCulled = false;
    for (const key of ['micro', 'depth', 'near', 'far', 'invViewProjection', 'viewProjection']) {
      this.blend.uniforms[key] = this.quad.material.uniforms[key]!;
    }
  }
  resolutionFactor = 1;
  resize() {
    const { renderer: r, target: t } = this;
    this.warnings = this.warnings.filter((x) => !x.startsWith('GPU ·'));
    const { clientWidth: innerWidth, clientHeight: innerHeight } = r.domElement;
    const requested = config.scale * this.resolutionFactor;
    const scale = Math.min(requested, this.maxSize / Math.max(innerWidth, innerHeight));
    const w = Math.max(1, Math.round(innerWidth * scale)),
      h = Math.max(1, Math.round(innerHeight * scale));
    if (scale !== requested) this.warnings.push('GPU · resolución limitada a ' + w + ' × ' + h);
    r.setSize(w, h, false);
    const samples = Math.max(0, ...this.sampleCounts.filter((s) => s <= config.aa));
    if (samples !== config.aa)
      this.warnings.push('GPU · MSAA solicitado ' + config.aa + '×, efectivo ' + samples + '×.');
    if (t.samples !== samples) t.dispose();
    t.samples = samples;
    t.setSize(w, h);
    this.quad.material.uniforms.size!.value.set(w, h);
    this.rig.camera.aspect = w / h;
    this.rig.updateProjection();
    this.cancel();
  }
  pending?: { cam: T.PerspectiveCamera; fence: WebGLSync | null; at: number };
  private release() {
    if (this.pending?.fence)
      (this.renderer.getContext() as WebGL2RenderingContext).deleteSync(this.pending.fence);
    this.pending = undefined;
  }
  cancel() {
    this.release();
    this.accum?.dispose();
    this.accum = undefined;
    this.count = 0;
    this.rig.camera.clearViewOffset();
  }
  accumulate() {
    this.cancel();
    const t = this.target;
    this.accum = new T.WebGLRenderTarget(t.width, t.height, {
      type: t.texture.type,
      depthBuffer: false,
    });
  }
  ready(fibers: Fibers) {
    const p = this.pending;
    if (!p?.fence) return true;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl.clientWaitSync(p.fence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
    if (textileConfig.optimize) {
      const ms = performance.now() - p.at;
      fibers.tuning = T.MathUtils.clamp(
        fibers.tuning * (ms > 55 ? 0.8 : ms < 26 ? 1.12 : 1),
        0.08,
        2,
      );
      fibers.budget = Math.floor((7000000 / (fibers.segments + 1)) * fibers.tuning);
    }
    return true;
  }
  render(scene: T.Scene, fibers: Fibers) {
    const { target: t, renderer: r, quad: q, accum: acc } = this;
    const cam = this.pending?.cam ?? this.rig.camera;
    const u = q.material.uniforms;
    if (!acc || this.count < this.max) {
      const continuing = !!this.pending;
      const origin = cam.position.clone();
      if (acc && !continuing) {
        const k = this.count + 1;
        const a = Math.PI * 2 * halton(k, 5),
          radius = config.dof
            ? (0.0005 * config.focal * Math.sqrt(halton(k, 7))) / config.aperture
            : 0;
        const dx = Math.cos(a) * radius,
          dy = Math.sin(a) * radius;
        cam.translateX(dx);
        cam.translateY(dy);
        const shift = (t.height * 0.5 * cam.projectionMatrix.elements[5]) / config.focus;
        cam.setViewOffset(
          t.width,
          t.height,
          halton(k, 2) - 0.5 - dx * shift,
          halton(k, 3) - 0.5 + dy * shift,
          t.width,
          t.height,
        );
      }
      r.setRenderTarget(t);
      if (continuing) {
        this.release();
        fibers.chunk();
        r.autoClear = false;
        try {
          r.render(fibers, cam);
        } finally {
          r.autoClear = true;
        }
      } else {
        cam.updateMatrixWorld();
        fibers.update(this.world, cam, this.rig.target, t.height, this.rig.follow);
        r.render(scene, cam);
      }
      if (!fibers.pending) {
        const s = textileConfig;
        const samples = s.shadows && fibers.visible && !s.view && !config.view ? s.shading * 4 : 0;
        u.micro!.value.set(
          s.length * 1e-6,
          s.thickness * 1e-6,
          samples,
          2 / (cam.projectionMatrix.elements[5] * t.height),
        );
        u.near!.value = cam.near;
        u.far!.value = cam.far;
        u.invViewProjection!.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
        u.viewProjection!.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      }
      if (fibers.pending) {
        const gl = r.getContext() as WebGL2RenderingContext;
        this.pending = {
          cam: continuing ? cam : cam.clone(),
          fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0),
          at: performance.now(),
        };
        gl.flush();
      }
      if (acc && !continuing) {
        cam.position.copy(origin);
        cam.clearViewOffset();
        cam.updateMatrixWorld();
      }
      if (this.pending) return;
      if (acc) {
        const saved = q.material;
        q.material = this.blend;
        this.blend.uniforms.current!.value = t.texture;
        this.blend.uniforms.weight!.value = 1 / ++this.count;
        r.setRenderTarget(acc);
        r.autoClear = this.count === 1;
        r.render(q, this.cam);
        r.autoClear = true;
        q.material = saved;
      }
    }
    if (acc) u.micro!.value.z = 0;
    u.frame!.value = acc ? acc.texture : t.texture;
    u.focal!.value = config.focal * 0.001;
    u.focus!.value = config.focus;
    u.fStop!.value = config.aperture;
    u.near!.value = cam.near;
    u.far!.value = cam.far;
    u.gain!.value = textileConfig.view
      ? 1
      : 2 ** (config.exposure + (this.rig.retainEV ? this.rig.contactEV : 0));
    u.dof!.value = config.dof && !acc;
    u.view!.value = config.view;
    u.blur!.value = acc || config.paused ? 0 : (config.blur * config.rate) / 60;
    if (u.blur!.value > 0) {
      for (const b of this.world.balls) {
        const center = u.centers!.value[b.id];
        if (b.active) center.copy(b.p);
        else center.setScalar(-300);
      }
    }
    r.setRenderTarget(null);
    r.render(q, this.cam);
  }
}
