import * as T from 'three';
import type { Globals } from './uniforms.ts';
import { random, clamp, R } from '../sim/table.ts';
import { mesh, surface } from './model.ts';

// Reference coordinates are converted once, including the direction of the cloth's Z axis.
export const repairs = [
  [500, 168, 75, 49, -1.64],
  [1193, 171, 97, 43, 1.3],
  [1620, 565, 70, 42, 0.06],
  [150, 741, 94, 53, -0.42],
  [626, 922, 89, 48, 1.09],
  [1518, 767, 116, 43, -0.83],
].map(([x, z, l, w, a]) => ({
  x: ((x! - 880) * 2.54) / 1564,
  z: ((z! - 535) * 1.27) / 850,
  l: l! * 0.00155,
  w: w! * 0.00155,
  a,
}));

export function wearField() {
  const width = 2048,
    height = 1024,
    data = new Uint8Array(width * height * 4),
    rand = random(800);
  // R dye loss to stains, G abrasion, B ruptures, A worn chalk line.
  function dab(
    x: number,
    y: number,
    rx: number,
    ry: number,
    a: number,
    k: number,
    strength: number,
  ) {
    const r = 2 * Math.max(rx, ry),
      c = Math.cos(a),
      s = Math.sin(a);
    for (
      let j = Math.max(0, Math.floor(((y - r - 110) * height) / 850));
      j < Math.min(height, ((y + r - 110) * height) / 850);
      j++
    )
      for (
        let i = Math.max(0, Math.floor(((x - r - 98) * width) / 1564));
        i < Math.min(width, ((x + r - 98) * width) / 1564);
        i++
      ) {
        const dx = ((i + 0.5) * 1564) / width + 98 - x,
          dy = ((j + 0.5) * 850) / height + 110 - y;
        const u = (dx * c + dy * s) / rx,
          v = (dy * c - dx * s) / ry;
        const d =
          Math.hypot(u, v) +
          0.082 * Math.sin(7 * u + 2 * v) * Math.cos(6 * v) +
          0.048 * Math.sin(v * 16 + 12 * u) +
          0.033 * Math.sin(dx * 0.7 - dy * 0.31) +
          0.088 * (rand() - 0.5);
        const offset = (j * width + i) * 4 + k;
        const value =
          k === 0
            ? 0.52 * clamp((1.1 - d) * 3) + 0.45 * Math.exp(-((d - 0.93) ** 2) * 180)
            : clamp((1.15 - d) * (k === 2 ? 5 : 1.75));
        data[offset] = Math.max(
          data[offset]!,
          255 * clamp(value * strength * (0.76 + rand() * 0.32)),
        );
      }
  }
  for (const [x, y, w, h, a] of [
    [214, 349, 75, 47, 0.39],
    [270, 225, 23, 26, 0.1],
    [150, 464, 48, 43, 0.5],
    [310, 840, 91, 36, 0.85],
    [969, 242, 33, 22, -0.3],
    [1330, 260, 123, 65, 0.93],
    [1560, 310, 25, 39, -0.2],
    [1133, 673, 40, 38, 0.44],
    [1234, 734, 24, 17, 1],
    [1012, 914, 90, 25, 0.5],
    [1479, 480, 22, 12, 0.54],
    [1579, 577, 34, 11, 0.2],
    [392, 652, 13, 9, 0.5],
    [1320, 949, 53, 35, 0.6],
    [544, 644, 34, 23, 0.4],
  ])
    dab(x!, y!, w!, h!, a!, 0, 0.82);
  for (const [x, y, w, h, a] of [
    [665, 330, 47, 19, -0.52],
    [1300, 550, 60, 21, -0.61],
    [490, 128, 88, 27, 0],
    [1596, 901, 26, 13, -0.94],
    [150, 191, 25, 10, -0.83],
    [1375, 947, 32, 12, 0.1],
  ])
    dab(x!, y!, w!, h!, a!, 1, 1);
  for (const [x, y] of [
    [367, 470],
    [343, 775],
    [1096, 394],
    [1440, 724],
    [192, 642],
  ]) {
    dab(x!, y!, 21, 11, -0.54, 1, 0.95);
    dab(x!, y!, 10, 7, 0.35, 2, 1);
    for (let i = 0; i < 13; i++)
      dab(
        x! + 32 * (rand() - 0.5),
        y! + 28 * (rand() - 0.5),
        rand() * 4,
        rand() * 3,
        rand() * 5,
        2,
        0.8,
      );
  }
  for (const t of repairs) {
    const c = Math.cos(t.a!),
      s = Math.sin(t.a!);
    for (let j = 0; j < 90; j++) {
      const u = (rand() - 0.5) * t.l,
        v = (j % 2 ? 1 : -1) * t.w * 0.505;
      dab(
        880 + ((t.x + u * c - v * s) * 1564) / 2.54,
        535 + ((t.z + u * s + v * c) * 850) / 1.27,
        5,
        1.8,
        t.a!,
        0,
        0.68,
      );
    }
  }
  for (const [x, y, l, a] of [
    [578, 840, 43, -0.64],
    [1000, 550, 14, 0.67],
    [343, 207, 18, 0.48],
    [1399, 605, 10, 1.7],
    [145, 722, 16, 1.1],
  ])
    dab(x!, y!, l!, 2, a!, 3, 0.9);
  for (let j = 0; j < height; j++)
    if (rand() > 0.08)
      for (let i = 495; i <= 497; i++) data[4 * (j * width + i) + 3] = 55 + rand() * 87;
  const t = new T.DataTexture(data, width, height);
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export function tape(group: T.Group, grain: T.Texture, globals: Globals) {
  const rng = random(90);
  const mat = surface(0x555946, 0.97, 0, grain, 0.00019);
  mat.side = T.DoubleSide;
  mat.transparent = true;
  mat.opacity = 0.92;
  mat.onBeforeCompile = (s) => {
    // Press the thin repair flush against the same bed as the ball. Reuse the
    // renderer's live sphere positions, including airborne and potted balls.
    s.uniforms.spheres = globals.centers;
    s.uniforms.radius = { value: R };
    s.uniforms.contactShadows = globals.contact;
    s.vertexShader =
      `
      uniform vec3 spheres[16];
      uniform float radius, contactShadows;
      varying float localOcclusion;
    ` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 patchPoint=(modelMatrix*vec4(position,1.)).xyz;
      localOcclusion=1.;
      for(int i=0;i<16;++i){
        vec3 delta=spheres[i]-patchPoint;
        if(delta.y<=0.||dot(delta,delta)>.028)continue;
        float gap=max(0.,spheres[i].y-radius);
        float contactDist=length(delta.xz);
        float pressure=(1.-smoothstep(.002,.011,contactDist))*(1.-smoothstep(0.,.001,gap));
        transformed.y=mix(transformed.y,.000009,pressure);
        localOcclusion*=1.-contactShadows*.96*exp(-contactDist*61.-gap*78.);
      }
    `,
      );
    s.fragmentShader =
      'varying float localOcclusion;\n' +
      s.fragmentShader
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight*=localOcclusion;\n#include <opaque_fragment>',
        )
        .replace(
          '#include <map_fragment>',
          `
 #include <map_fragment>
 vec2 t=vMapUv;
 float glue=exp(-abs(t.y-.021)*56.)+exp(-abs(t.y-.98)*68.);
 float crease=sin(t.x*23.+t.y*4.+.55*sin(t.y*6.));
 float weft=sin(t.x*890.)*sin(t.y*470.)*(1.-smoothstep(.0008,.006,fwidth(t.x)));
 float edge=min(min(t.x,t.y),min(1.-t.x,1.-t.y));
 diffuseColor.rgb*=1.04+.23*weft+.14*pow(abs(crease),15.)-.26*glue-.20*exp(-edge*65.);
 diffuseColor.a*=.80+.20*smoothstep(.0,.05,edge);
 `,
        );
  };
  for (const { x, z, l, w, a } of repairs) {
    const g = new T.PlaneGeometry(l, w, 120, 56).rotateX(-Math.PI / 2),
      p = g.attributes.position;
    const phase = rng() * 10;
    for (let i = 0; i < p!.count; i++) {
      const u = p!.getX(i) / l,
        v = p!.getZ(i) / w;
      const end = Math.abs(u) > 0.499,
        side = Math.abs(v) > 0.499;
      const edge = Math.max(Math.abs(u), Math.abs(v)) * 2;
      const ridge = Math.sin(u * 19 + v * 4 + phase + 0.55 * Math.sin(v * 6));
      const y =
        0.000185 +
        0.00012 * ridge ** 12 +
        0.00036 * edge ** 14 * (0.5 + 0.5 * Math.sin(21 * u + 15 * v)) +
        0.000045 * rng();
      p!.setXYZ(
        i,
        u * l + (end ? (rng() - 0.5) * 0.002 : 0),
        y,
        v * w + (side ? (rng() - 0.5) * 0.00085 : 0),
      );
    }
    g.computeVertexNormals();
    const o = mesh(group, g, mat, x, 0, z);
    o.rotation.y = -a!;
    o.castShadow = false;
  }
}

export const wearShader = `
uniform sampler2D wearTex;
uniform vec4 patches[6];
uniform vec2 angles[6];
vec4 wearAt(vec2 p){
 if(vintage<.5)return vec4(0.);
 return textureLod(wearTex,p/(2.*bounds)+.5,0.);
}
bool taped(vec2 p){
 if(vintage<.5)return false;
 for(int i=0;i<6;i++){
 vec2 d=p-patches[i].xy;
 vec2 a=angles[i];
 vec2 uv=abs(vec2(dot(d,a),dot(d,vec2(-a.y,a.x))));
 if(all(lessThan(uv,patches[i].zw+vec2(.0011,.0005))))return true;
 }
 return false;
}
vec3 tint(vec4 wear){
 vec3 base=mix(baize,vec3(.097,.084,.044),wear.g*.81);
 base=mix(base,vec3(.006,.003,.001),wear.b);
 return base*(1.-wear.r*.65)+wear.a*vec3(.075,.067,.042);
}
`;
