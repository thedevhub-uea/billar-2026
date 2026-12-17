import * as T from 'three';

// Gameplay selects a subset. The gallery can exercise every family separately.
// Reserve separate pools so smoke cannot displace reward geometry.
const limits = { coins: 1024, confetti: 10000, sparks: 5000, chips: 1024, smoke: 256, ring: 1 };
type Family = keyof typeof limits;
const lifetimes = { coins: 1.6, confetti: 2.4, sparks: 0.85, chips: 1.4, smoke: 1.8, ring: 0.8 };
function emitter(family: Family) {
  const source =
    family === 'coins'
      ? new T.CylinderGeometry(1, 1, 0.22, 12)
      : family === 'chips'
        ? new T.TetrahedronGeometry()
        : new T.PlaneGeometry(2, 2);
  const geometry = new T.InstancedBufferGeometry();
  geometry.setIndex(source.index);
  for (const [name, attribute] of Object.entries(source.attributes))
    geometry.setAttribute(name, attribute);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: family === 'coins' || family === 'chips',
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: family === 'sparks' || family === 'ring' ? T.AdditiveBlending : T.NormalBlending,
    defines: { [family.toUpperCase()]: 1 },
    uniforms: {
      age: { value: 0 },
      life: { value: lifetimes[family] },
      seed: { value: 0 },
      origin: { value: new T.Vector3() },
    },
    vertexShader: `
  uniform float age,life,seed;
  uniform vec3 origin;
  varying vec4 tint;
  varying vec2 coord;
  float hash(float x){return fract(sin(x*12.9898)*43758.5453);}
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    float i=float(gl_InstanceID)+seed;
    float a=hash(i)*6.283185,b=hash(i+152.3),c=hash(i+97.7);
    float t=age*(.85+.15*c);
    float fade=1.-smoothstep(.65,1.,age/life);
    vec3 center=origin;
    vec3 p=position;
    coord=p.xy;
    vec3 color=vec3(1.,.53,.08);
    #if defined(COINS)||defined(CHIPS)
      coord=position.xz;
      float vy=1.3+b*1.65;
      float hit=(vy+sqrt(vy*vy+19.62*max(0.,origin.y-.02)))/9.81;
      center.xz+=vec2(cos(a),sin(a))*(.25+1.15*c)*min(t,hit+.22);
      float dt=max(0.,t-hit);
      center.y=t<hit?origin.y+t*(vy-4.905*t):.02+max(0.,dt*(.4*vy-4.905*dt));
      mat2 spin=rot((b*6.28+min(t,hit+.22)*(7.+12.*c))*(1.-smoothstep(hit,hit+.23,t)));
      vec3 n=normal;
      n.xy=spin*n.xy;
      p.xy=spin*p.xy;
      mat2 axis=rot(a);
      n.xz=axis*n.xz;
      p.xz=axis*p.xz;
      p*=.012+.006*c;
      #ifdef CHIPS
        color=mix(vec3(.05,.46,.54),vec3(.48,.96,1.),c);
        p*=.5;
      #endif
      float shine=pow(abs(dot(n,normalize(vec3(.3,1.,.4)))),18.);
      color=color*(.18+.82*abs(dot(n,normalize(vec3(-.4,.8,.44)))))+shine*1.7;
    #elif defined(CONFETTI)
      center.xz+=vec2(cos(a),sin(a))*(.15+1.28*b)*min(t,1.)+.04*sin(a+t*9.);
      center.y+=max(0.,(.35+.62*c)*sin(min(1.5708,3.*t))-.65*t);
      p.xy=rot(a+t*7.)*(p.xy*vec2(.004,.012));
      p.xz=rot(t*11.+b)*p.xz;
      color=.48+.46*cos(vec3(0.,2.,4.)+6.283*b);
    #elif defined(SPARKS)
      center+=vec3(cos(a),.6+b,sin(a))*(.3+c)*t;
      center.y-=1.4*t*t;
      p.xy=rot(a)*(p.xy*vec2(.011,.0015));
      fade*=.65;
    #elif defined(SMOKE)
      center.y+=t*(.22+.21*b);
      center.xz+=vec2(cos(a+t),sin(a+t))*.18*t;
      p.xy*=.018+.056*t;
      color=vec3(.58,.68,.85);
      fade*=.065;
    #else
      p=vec3(p.x,0.,p.y)*(.03+t);
    #endif
    tint=vec4(color,fade);
    #if defined(SMOKE)||defined(SPARKS)
      gl_Position=projectionMatrix*(modelViewMatrix*vec4(center,1.)+vec4(p,0.));
    #else
      gl_Position=projectionMatrix*modelViewMatrix*vec4(center+p,1.);
    #endif
  }`,
    fragmentShader: `
   varying vec4 tint;
   varying vec2 coord;
   void main(){
     gl_FragColor=tint;
     #ifdef COINS
       float r=length(coord);
       float edge=smoothstep(.71,.81,r)*(1.-smoothstep(.88,.96,r));
       float diamond=1.-smoothstep(.28,.4,abs(coord.x)+abs(coord.y));
       gl_FragColor.rgb*=.78+.95*edge+.7*diamond;
     #endif
     #ifdef SMOKE
       gl_FragColor.a*=1.-smoothstep(.05,1.,length(coord));
     #endif
     #ifdef RING
       gl_FragColor.a*=1.-smoothstep(.002,.026,abs(length(coord)-.93));
     #endif
   }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
export class Celebrations extends T.Group {
  private pools = new Map<
    Family,
    { mesh: ReturnType<typeof emitter>; start: number; seed: number }
  >();
  emit(family: Family, count: number, seed: number, start: number, origin: T.Vector3) {
    if (!Object.hasOwn(limits, family) || !Number.isFinite(count) || count < 1) return;
    if (![seed, start, origin.x, origin.y, origin.z].every(Number.isFinite)) return;
    let slot = this.pools.get(family);
    if (slot && slot.start === start && slot.seed === seed) return;
    if (!slot) {
      slot = { mesh: emitter(family), start, seed };
      this.pools.set(family, slot);
      this.add(slot.mesh);
    }
    slot.seed = seed;
    slot.start = start;
    const { mesh } = slot;
    mesh.geometry.instanceCount = Math.min(limits[family], Math.floor(count));
    mesh.material.uniforms.origin!.value.copy(origin);
    mesh.material.uniforms.seed!.value = seed;
    mesh.material.uniforms.age!.value = 0;
    mesh.visible = true;
  }
  update(time: number) {
    for (const [family, { mesh, start }] of this.pools) {
      mesh.visible = time >= start && time - start < lifetimes[family];
      mesh.material.uniforms.age!.value = time - start;
    }
  }
  counts() {
    return Object.fromEntries(
      [...this.pools].map(([key, { mesh }]) => [
        key,
        mesh.visible ? mesh.geometry.instanceCount : 0,
      ]),
    );
  }
  reset() {
    for (const slot of this.pools.values()) {
      slot.mesh.visible = false;
      slot.start = -Infinity;
    }
  }
  override dispose() {
    for (const { mesh } of this.pools.values()) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.clear();
    this.pools.clear();
  }
}

// Independent visual clock. Do not consume the simulation's random stream or
// emit events from the authoritative solver. Each family owns one bounded slot.
export class TableBursts extends Celebrations {
  private clock = 0;
  private serial = 0;
  private nextSpark = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');
  constructor(
    private camera: T.PerspectiveCamera,
    private level: () => number,
  ) {
    super();
  }
  advance(seconds: number) {
    if (this.reduced.matches || this.level() <= 0) {
      this.reset();
      return;
    }
    this.clock += Math.max(0, seconds);
    this.update(this.clock);
  }
  burst(kind: 'impact' | 'combo' | 'clear', position: T.Vector3, strength: number) {
    const level = this.level();
    if (level <= 0 || this.reduced.matches || !Number.isFinite(strength)) return;
    const distance = this.camera.position.distanceTo(position);
    // Keep near-field billboards out of macro inspection. Bound screen coverage
    // using projected size and lower the count in distant views.
    if (distance < 0.24 || distance > 10) return;
    const footprint = this.camera.projectionMatrix.elements[5] / distance;
    const scale = Math.min(1, level / 50, 2 / footprint, 2 * footprint);
    if (kind === 'impact') {
      if (strength < 0.12 || this.clock < this.nextSpark) return;
      this.nextSpark = this.clock + 0.12;
      this.emit(
        'sparks',
        Math.ceil(scale * Math.min(20, 40 * strength)),
        ++this.serial,
        this.clock,
        position,
      );
    } else if (kind === 'combo') {
      this.emit('ring', 1, ++this.serial, this.clock, position);
    } else {
      this.emit('confetti', Math.ceil(72 * scale), ++this.serial, this.clock, position);
    }
  }
  override reset() {
    super.reset();
    this.clock = this.serial = this.nextSpark = 0;
  }
}
