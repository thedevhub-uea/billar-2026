import * as T from 'three';
import { repairs } from './wear.ts';
import { textileConfig as s, NX, NZ } from '../fiber-settings.ts';
import { R } from '../sim/table.ts';
import type { Ball } from '../sim/ball.ts';
import type { World } from '../sim/world.ts';
import { config } from '../config.ts';
import { grain, paintNumbers, patina } from './resources.ts';
import type { ClothUpload } from './cloth-upload';
export const palette = [
  '#fff5d9',
  '#ffb600',
  '#0440bd',
  '#d21519',
  '#652692',
  '#f95b0c',
  '#00734a',
  '#7f131a',
  '#111014',
];
export function touching(b: Ball) {
  return b.active && b.onCloth && b.bag < 0 && Math.abs(b.p.y - R) < 1e-7;
}
function deformationMap(w: World) {
  const map = new T.DataTexture(
    w.cloth.data,
    w.cloth.cols,
    w.cloth.rows,
    T.RGBAFormat,
    T.FloatType,
  );
  map.needsUpdate = true;
  return map;
}
export function globals(w: World) {
  const map = deformationMap(w);
  const layout = new T.DataTexture(
    new Float32Array((NX + 1) * (NZ + 1) * 4),
    NX + 1,
    NZ + 1,
    T.RGBAFormat,
    T.FloatType,
  );
  layout.needsUpdate = true;
  return {
    baize: { value: new T.Vector3() },
    vintage: { value: 0 },
    wearTex: { value: null as T.Texture | null },
    patches: { value: repairs.map((t) => new T.Vector4(t.x, t.z, t.l / 2, t.w / 2)) },
    angles: { value: repairs.map((t) => new T.Vector2(Math.cos(t.a!), Math.sin(t.a!))) },
    centers: { value: w.balls.map(() => new T.Vector3()) },
    orient: { value: w.balls.map(() => new T.Vector4()) },
    /** Number painted on each ball, its ID by default. */
    faces: { value: w.balls.map((b) => b.id) },
    colors: { value: palette.map((c) => new T.Color(c)) },
    tip: { value: new T.Vector3() },
    shaft: { value: new T.Vector3() },
    cueOn: { value: 0 },
    imprint: { value: new T.Vector3(0, 3, 0) },
    noiseTex: { value: grain() },
    scratchTex: { value: patina() },
    numberTex: { value: paintNumbers() },
    nap: { value: map },
    layoutTex: { value: layout },
    foot: { value: w.balls.map(() => new T.Vector4()) },
    rolling: { value: w.balls.map(() => new T.Vector2()) },
    textileView: { value: 0 },
    napTau: { value: 1.65 },
    shape: { value: new T.Vector4() },
    drawRangeM: { value: new T.Vector2() },
    population: { value: new T.Vector4() },
    detailRange: { value: new T.Vector4() },
    rootScale: { value: 1 },
    renderPolicy: { value: 0 },
    liveZones: { value: 0 },
    now: { value: 0 },
    contact: { value: 1 },
    mode: { value: 0 },
    tracks: { value: 1 },
    reflection: { value: 2 },
    indirect: { value: 1 },
    hit: { value: w.railHits.map(() => new T.Vector4()) },
    holes: { value: w.nets.map((net) => net.center) },
  };
}
export type Globals = ReturnType<typeof globals>;
export function sync(g: Globals, w: World, upload?: ClothUpload) {
  for (const b of w.balls) {
    const p = g.centers.value[b.id]!;
    if (b.active) p.copy(b.p);
    else p.set(0, -50, 0);
    g.foot.value[b.id]!.set(b.v.x + R * b.w.z, b.v.z - R * b.w.x, b.w.y, +touching(b));
    g.rolling.value[b.id]!.set(b.v.x, b.v.z);
    const q = b.q;
    g.orient.value[b.id]!.set(-q.x, -q.y, -q.z, q.w);
  }
  for (let i = 0; i < 6; i++) {
    const a = w.railHits[i]!;
    g.hit.value[i]!.set(a.p.x, a.p.z, a.strength, w.time - a.time);
  }
  g.now.value = w.time;
  g.mode.value = config.view;
  g.contact.value = +config.contact;
  const field = w.cloth.settings;
  g.tracks.value = +(config.showTracks && field.enabled);
  g.napTau.value = w.cloth.tau;
  g.shape.value.set(
    field.radius * 0.001,
    1 / Math.sqrt(field.stiffness),
    s.magnification,
    +field.persistent,
  );
  g.textileView.value = s.view;
  g.reflection.value = config.reflection;
  g.indirect.value = +config.studio;
  const { cols, rows } = w.cloth;
  if (g.nap.value.image.data !== w.cloth.data) {
    g.nap.value.dispose();
    g.nap.value = deformationMap(w);
    w.cloth.changed.clear();
    return;
  }
  const map = g.nap.value;
  if (w.cloth.changed.size) {
    map.clearUpdateRanges();
    if (upload && w.cloth.changed.size < rows / 2) {
      upload.send(map, w.cloth.data, cols, w.cloth.changed);
      w.cloth.changed.clear();
      return;
    }
    if (w.cloth.changed.size < rows / 2)
      for (const y of w.cloth.changed) map.addUpdateRange(y * cols * 4, cols * 4);
    map.needsUpdate = true;
    w.cloth.changed.clear();
  }
}
export const common = /* glsl */ `
uniform vec3 centers[16],holes[6],colors[9],tip,shaft,imprint;
uniform vec4 orient[16],hit[6];
uniform float cueOn,now,contact,tracks,indirect;
uniform int mode,reflection;
uniform sampler2D noiseTex,scratchTex,numberTex,nap;
const float R=.028575;
const vec2 bounds=vec2(1.27,.635);
uniform float vintage;
uniform vec3 baize;
const vec3 key=vec3(-.413,.809,-.416);
const vec3 fill=vec3(.735,.55,.398);
const vec3 warm=vec3(1.,.945,.84);
float sat(float v){return clamp(v,0.,1.);}
float sq(float v){return v*v;}
vec3 rotateQ(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+v*q.w);}
float pool(vec3 p){
 return .37+.89*exp(-dot(p.xz,p.xz*vec2(.78,1.86)))+.32*exp(-sq((p.x+.68)*2.2)-sq((p.z+.18)*1.5));
}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
vec3 debugSurface(vec3 c,vec3 n,float r,vec3 p){
 if(mode==2)return n*.5+.5;
 if(mode==3)return vec3(r*r);
 if(mode==4)return vec3(1.-exp(-distance(p,cameraPosition)*.5));
 return c;
}
`;
