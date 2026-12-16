import { wearShader } from './wear.ts';
import * as T from 'three';
import { common, type Globals } from './uniforms.ts';

export const fabric =
  common +
  wearShader +
  /* glsl */ `
uniform sampler2D layoutTex;
uniform vec4 foot[16],shape;
uniform vec2 rolling[16];
uniform int textileView;
uniform vec2 drawRangeM;
uniform vec4 population,detailRange;
uniform float rootScale;
uniform int renderPolicy,liveZones;
uniform float napTau;
vec3 sampleState(ivec2 cell){
 vec4 field=texelFetch(nap,clamp(cell,ivec2(0),textureSize(nap,0)-1),0);
 float age=max(0.,now-field.w)/napTau;
 return age>6.?vec3(0.):field.xyz*exp(-age);
}
vec3 track(vec2 p){
 if(shape.w<.5||tracks<.5)return vec3(0.);
 vec2 uv=(p/(2.*bounds)+.5)*vec2(textureSize(nap,0))-.5;
 ivec2 c=ivec2(floor(uv));
 vec2 a=fract(uv);
 return mix(mix(sampleState(c),sampleState(c+ivec2(1,0)),a.x),
 mix(sampleState(c+ivec2(0,1)),sampleState(c+ivec2(1,1)),a.x),a.y)*tracks;
}
// Analytic live patch. Only load-bearing sphere contacts reach this branch.
// xy stores the two tangent components, z the compression, w the active load.
vec4 respond(vec2 p,vec3 memory,bool live){
 if(tracks<.5)return vec4(0.);
 float load=0.;
 if(live)for(int i=0;i<16;++i){
 if(foot[i].w==0.)continue;
 vec2 d=p-centers[i].xz;
 float t=1.-dot(d,d)/(shape.x*shape.x);
 if(t<=0.)continue;
 float w=t*t*(3.-2.*t);
 vec2 slip=foot[i].xy+foot[i].z*vec2(d.y,-d.x);
 vec2 roll=rolling[i];
 vec2 shear=.93*slip/(.065+length(slip))+.28*roll/(.09+length(roll));
 vec2 lean=shape.y*(shear+.24*d/shape.x);
 memory.xy=mix(memory.xy,lean/max(1.,length(lean)),w);
 load=max(load,w*min(1.,shape.y));
 }
 memory.z=max(memory.z,load);
 memory.xy*=shape.z;
 memory.xy/=max(1.,length(memory.xy)/1.55);
 float compression=shape.z>1.?1.-pow(1.-sat(memory.z),shape.z):memory.z*shape.z;
 return vec4(memory.xy,sat(compression),load);
}
// Distances are evaluated at physical roots. Only the recovering wake is
// sampled on a spatial grid. Interpolate signed distances before the falloff.
float wake(vec2 p){
 vec2 uv=clamp((p+bounds)/.0127,vec2(0.),vec2(199.9999,99.9999));
 ivec2 c=ivec2(uv);
 vec2 a=fract(uv);
 return mix(mix(texelFetch(layoutTex,c,0).b,texelFetch(layoutTex,c+ivec2(1,0),0).b,a.x),
 mix(texelFetch(layoutTex,c+ivec2(0,1),0).b,texelFetch(layoutTex,c+ivec2(1,1),0).b,a.x),a.y);
}
vec4 planAt(vec2 p,int zoneMask){
 if(renderPolicy==0)return vec4(0.);
 float d=distance(cameraPosition,vec3(p.x,0.,p.y));
 float q=detailRange.z>0.?pow(1.-smoothstep(detailRange.x,detailRange.y,d),detailRange.z):1.;
 float peak=population.w;
 float base=min(peak,8.87095*rootScale);
 float region=1.;
 if(renderPolicy==1){
 float dx=length(p-population.xy);
 region=1.-smoothstep(population.z-detailRange.w,population.z,dx);
 q*=region;
 }
 if(renderPolicy==2){
 float closest=wake(p);
 // The mask skips distant balls without ever clipping a live zone by cell.
 for(int i=0;i<16;++i){
 if(zoneMask==0||closest>=1.)break;
 if((zoneMask&1)!=0)closest=max(closest,.5+(population.z-length(p-centers[i].xz))/detailRange.w);
 zoneMask>>=1;
 }
 region=smoothstep(0.,1.,closest);
 }
 float n=mix(base,peak,q);
 if(renderPolicy==2)n*=region;
 if(drawRangeM.y>0.)n*=1.-smoothstep(drawRangeM.x,drawRangeM.y,d);
 return vec4(n,region,q,n/peak);
}
vec4 planAt(vec2 p){return planAt(p,liveZones);}
float visibility(vec3 p){
 if(contact<.5)return 1.;
 float shade=1.,ambient=1.,second=1.;
 for(int i=0;i<16;++i){
 vec3 rel=centers[i]-p;
 float height=rel.y;
 if(height<-.01||dot(rel,rel)>.7)continue;
 vec2 s=rel.xz;
 float dist=length(s);
 // Elliptical projection of the two area lights. Penumbra widens in flight.
 float rad=max(.003,.40*height);
 float h=dot(rel,key);
 float k=length(rel-key*h);
 shade*=mix(.16,1.,smoothstep(R-rad,R+rad,k));
 float d=length(rel-fill*dot(rel,fill));
 second*=mix(.47,1.,smoothstep(R-rad*1.6,R+rad*1.6,d));
 ambient*=1.-.989*exp(-max(0.,dist-.003)*39.-max(0.,height-R)*68.);
 ambient*=1.-.29*exp(-sq(dist/.047)-max(0.,height-R)*35.);
 }
 float v=(.57*shade+.22*second+.21)*(.026+.974*ambient);
 if(cueOn>.5){
 vec2 l=shaft.xz-key.xz*shaft.y/key.y;
 vec2 s=p.xz-tip.xz+key.xz*(tip.y-p.y)/key.y;
 float t=clamp(dot(l,s)/dot(l,l),0.,1.47);
 float w=.006+.005*t;
 float blur=max(.002,.25*(tip.y+t*shaft.y));
 v*=1.-.43*min(1.,w/blur)*(1.-smoothstep(w-blur,w+blur,length(s-l*t)));
 }
 return v;
}
float edgeShade(vec3 p){
 vec2 dist=bounds-abs(p.xz);
 float f=smoothstep(.04,.087,abs(p.x));
 float z=dist.y+(1.-f)*.1;
 float d=max(0.,min(dist.x,z));
 float a=(1.-.44*exp(-d*91.)-.11*exp(-d*16.));
 float lightDist=min(1.27+p.x,(.635+p.z)+(1.-f)*.1);
 a*=.54+.46*smoothstep(-.006,.052,lightDist);
 for(int i=0;i<6;i++)a*=.4+.6*smoothstep(.065,.102,length(p.xz-holes[i].xz));
 return a;
}
`;
export const diagnostics = /* glsl */ `
vec3 compass(vec2 d){
 vec2 h=d/max(.0001,length(d));
 return .48+.43*vec3(h.x,-.5*h.x+.866*h.y,-.5*h.x-.866*h.y);
}
vec3 inspectTextile(vec2 p,vec4 state,vec2 rest,vec2 leaned,bool strand){
 vec4 plan=planAt(p);
 vec3 muted=vec3(.008,.025,.05);
 float level=plan.a;
 if(textileView==1)return mix(muted,strand?vec3(.95,.74,.15):vec3(.015,.55,.42),step(.0001,plan.r));
 if(textileView==2)return mix(muted,vec3(.94,.69,.1),smoothstep(.15,.95,level));
 if(textileView==3){
 vec2 uv=(p+bounds)/.0127;
 vec2 grid=abs(fract(uv-.5)-.5)/max(vec2(.0001),fwidth(uv));
 return mix(mix(muted,vec3(.02,.31,.23),sqrt(level)),vec3(.8,.58,.13),1.-smoothstep(.4,1.1,min(grid.x,grid.y)));
 }
 if(textileView==4)return mix(muted,vec3(1.,.165,.015),sqrt(state.w));
 if(textileView==5){
 vec2 d=state.xy;
 float mag=sat(length(d));
 vec2 axis=d/max(.0001,mag);
 vec2 cell=fract(p/.00094)-.5;
 vec2 c=vec2(dot(cell,axis),dot(cell,vec2(-axis.y,axis.x)));
 float shaft=max(abs(c.y)-.044,abs(c.x)-.31);
 float head=max(abs(c.y)-(.41-c.x)*.68,abs(c.x-.23)-.16);
 float a=1.-smoothstep(-.012,.025,min(shaft,head));
 return mix(muted,mix(compass(d)*.31,vec3(.97,.88,.59),a),smoothstep(0.,.11,mag));
 }
 if(textileView==6||textileView==7)return strand?compass(textileView==6?rest:leaned):muted;
 if(textileView==8)return mix(muted,vec3(.92,.24,.055)+.33*vec3(state.xy,0.),sqrt(state.z));
 if(textileView==9)return mix(muted,mix(vec3(.18,.5,1.),vec3(1.,.37,.06),state.w),sqrt(state.z));
 return mix(vec3(.025,.055,.32),vec3(.98,.34,.04),sqrt(level));
}
`;
export function textile(g: Globals, rail = -1) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...g, rail: { value: rail } },
    vertexShader:
      common +
      /* glsl */ `
 uniform int rail;
 varying vec3 pos,N;
 void main(){
 pos=(modelMatrix*vec4(position,1.)).xyz;N=mat3(modelMatrix)*normal;
 if(rail>=0){
 vec4 c=hit[rail];
 vec2 outAxis=abs(pos.x)>1.265?vec2(sign(pos.x),0.):vec2(0.,sign(pos.z));
 float scale=exp(-sq(length(pos.xz-c.xy)*43.)-sq((pos.y-.033)*64.));
 pos.xz+=outAxis*.0035*scale*c.z*exp(-c.w*95.)*cos(c.w*170.);
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`,
    fragmentShader:
      fabric +
      diagnostics +
      /* glsl */ `
 uniform int rail;
 varying vec3 pos,N;
 void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-pos);
 vec2 p=pos.xz;
 if(rail>=0)p+=pos.y*abs(n.xz);
 vec2 uv=p*vec2(2320.,2820.);
 float pix=max(length(dFdx(uv)),length(dFdy(uv)));
 float detail=1.-smoothstep(.2,1.3,pix);
 vec4 flake=texture(noiseTex,p*5.2);
 vec4 grain=texture(noiseTex,p*.69);
 vec4 thread=texture(noiseTex,p*46.);
 vec4 fleck=texture(noiseTex,p*1.72);
 vec4 state=rail<0?respond(p,track(p),true):vec4(0.);
 if(rail<0&&textileView>0){
 gl_FragColor=vec4(inspectTextile(p,state,vec2(0.),vec2(0.),false),1.);
 return;
 }
 vec2 w=uv+.136*(flake.rg-.5)+.12*(grain.gb-.5)+.026*(thread.rg-.5);
 float over=sin(3.141593*w.x)*sin(3.141593*w.y);
 vec2 arch=sin(w*6.283185);
 float weave=mix(arch.x,arch.y,smoothstep(-.08,.08,over));
 float yarn=sin(6.283185*(w.x*8.+w.y*2.+thread.x*.25))*(1.-smoothstep(.03,.17,pix));
 float dip=abs(over);
 vec2 bump=detail*(arch*vec2(.105,.128)*(2.*smoothstep(-.19,.19,over)-1.)+.38*(thread.xy-.5));
 n=normalize(n+vec3(bump.x+state.x*.12,0.,bump.y+state.y*.12));
 float fibre=1.+.27*(flake.x-.5)+.20*(fleck.y-.5)+.124*(grain.z-.5)+.061*(texture(noiseTex,p*.086).r-.5);
 fibre+=.043*(texture(noiseTex,p*vec2(.013,.75)).x-.5)+.029*(texture(noiseTex,p*vec2(.31,.02)).x-.5);
 float lint=texture(noiseTex,p*vec2(23.,10.)).z-.5;
 float nearField=1.-smoothstep(.035,.18,distance(cameraPosition,pos));
 fibre+=nearField*(.39*lint+.13*(texture(noiseTex,p*vec2(9.,19.)).x-.5));
 fibre+=detail*(.067*weave+.16*(dip-.43)+.058*yarn+.57*(thread.z-.5));
 float sheen=pow(1.-abs(dot(v,n)),3.)*(.25+.13*abs(v.z));
 float illum=pool(pos)*(.33+.78*max(0.,dot(n,key))+.18*max(0.,dot(n,fill)));
 float shadow=visibility(pos);
 if(rail<0)shadow*=edgeShade(pos);
 else shadow*=.5+.5*smoothstep(0.,.042,pos.y);
 vec4 wear=vec4(0.);
 if(vintage>.5){
 if(rail<0){
 wear=texture(wearTex,p/(2.*bounds)+.5);
 if(taped(p))state=vec4(0.);
 }else{
 wear.g=.53*smoothstep(.57,.84,texture(noiseTex,p*.085).x+.24*(grain.y-.5));
 }
 fibre+=wear.g*(.38*weave*detail+.28*(flake.r-.5));
 }
 if(rail>=0 && vintage>.5)illum*=1.35+.68*smoothstep(.03,.045,pos.y);
 vec3 color=tint(wear)*fibre*illum;
 color+=sheen*mix(vec3(.11,.27,.25),vec3(.135,.16,.09),vintage)*(1.-.6*wear.g)*fibre;
 color*=1.-state.z*.11+dot(v.xz,state.xy)*.16;
 float speck=smoothstep(.92,.995,thread.g)*smoothstep(.86,.99,flake.r);
 color+=speck*vec3(.28,.39,.45);
 color*=shadow+.008*nearField*detail;
 if(mode==9)color=mix(color*.2,vec3(.97,.51,.06)+vec3(state.xy,0.),state.z);
 if(mode==11)color=mix(vec3(.09,.2,.6),vec3(.2,.8,.16),rail<0?sqrt(planAt(p).a):detail);
 gl_FragColor=vec4(debugSurface(color,n,.83+.14*flake.g-.19*wear.g,pos),1.);
 }`,
  });
}
