import * as T from 'three';
import { fabric, diagnostics } from './baize.ts';
import type { Globals } from './uniforms.ts';

// R2 in integer arithmetic. The first n points remain fixed when a tile grows.
// A tile identifier and an ordinal are the full persistent address of a root.
export function ribbonMaterial(g: Globals, descriptors: T.DataTexture) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      ...g,
      descriptors: { value: descriptors },
      block: { value: 1 },
      first: { value: 0 },
      skip: { value: 0 },
      sizeUm: { value: new T.Vector2() },
      fiberQuality: { value: new T.Vector4() },
      transitionBand: { value: 0.04 },
    },
    vertexShader:
      fabric +
      /* glsl */ `
 uniform highp sampler2D descriptors;
 uniform int block,first,skip;
 uniform vec2 sizeUm;
 uniform float transitionBand;
 varying vec3 vPos,vTangent;
 varying vec4 vState,vDetail;
 varying vec2 vRest;
 uint mixBits(uint x){
 x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;
 return x;
 }
 void main(){
 int index=gl_InstanceID+skip;
 int record=first+index/block;
 ivec4 span=ivec4(texelFetch(descriptors,ivec2(record&511,record>>9),0));
 int ordinal=span.y+(index&(block-1));
 uint tile=uint(span.x)+1u;
 uint seed=mixBits(tile);
 uvec2 bits=uvec2(seed,mixBits(seed))+uint(ordinal)*uvec2(3242174889u,2447445414u);
 vec2 uv=vec2(bits>>8u)*(1./16777216.);
 vec2 p=(vec2(span.x%200,span.x/200)+uv)*.0127-bounds;
 gl_Position=vec4(3.,3.,3.,1.);
 if((span.z&1)!=0)for(int i=0;i<6;i++)if(length(p-holes[i].xz)<.066){
 if(ordinal!=0)return;
 // Keep one stable sample even in the tiniest remnant of cloth by a pocket.
 vec2 mid=(vec2(span.x%200,span.x/200)+.5)*.0127-bounds;
 vec2 outward=sign(mid-holes[i].xz);
 vec2 corner=mid+outward*.006349;
 float margin=max(0.,length(corner-holes[i].xz)-.066);
 p=corner-outward*uv*min(.006,.5*margin);
 }
 uint rand=mixBits(uint(ordinal)^seed);
 vec4 r=vec4((uvec4(rand)>>uvec4(0u,8u,16u,24u))&255u)*(1./255.);
 vec4 damage=wearAt(p);
 if(vintage>.5 && (taped(p)||hash(p*131.)<max(.74*damage.g,damage.b)))return;
 float weight=1.;
 if((span.z&8)!=0){
 float demand=planAt(p,span.w).x;
 float rank=float(ordinal)+.09+.82*r.w;
 float band=max(.001,min(max(.55,demand*transitionBand),population.w-demand));
 weight=smoothstep(-band,band,demand-rank);
 if(weight<.003||demand<=.001)return;
 }
 vec4 state=vec4(0.);
 if((span.z&6)!=0)state=respond(p,(span.z&2)!=0?track(p):vec3(0.),(span.z&4)!=0);
 float angle=damage.g*(2.5*r.z-1.)+r.x*6.283185+.22*sin(12.56637*r.x);
 vec2 axis=vec2(cos(angle),sin(angle));
 vec2 normal=vec2(-axis.y,axis.x);
 float y=position.y,y2=y*y;
 float len=sizeUm.x*1.e-6*(.53+.9*r.z*r.z);
 len*=1.+damage.g*(r.w>.88?.55:-.54);
 float height=len*(.17+.29*r.w)*(1.-.59*damage.g);
 float curve=(r.y-.5)*.61;
 float twist=(r.z-.5)*.82;
 float recoil=.83+.41*r.x;
 // Cubic cantilever with its root attached to the original weave.
 vec2 rest=axis*(.64+.24*r.y);
 vec2 bend=normal*curve+state.xy*.69-rest*state.z*.33;
 float flatten=1.-.81*state.z;
 float lift=height*flatten*weight;
 vec2 path=len*(rest*y+bend*y2+normal*twist*y2*(1.-y));
 float h=lift*(1.93*y-1.07*recoil*y2)-.000003;
 vec3 pos=vec3(p.x+path.x,h,p.y+path.y);
 vec2 slope=len*(rest+2.*bend*y+normal*twist*y*(2.-3.*y));
 vec3 dir=normalize(vec3(slope.x,lift*(1.93-2.14*recoil*y),slope.y));
 vec3 eye=cameraPosition-pos;
 vec3 lateral=cross(dir,eye);
 float width=sizeUm.y*.5e-6*(.61+.71*r.y)*(1.-.21*y-.68*y2*y)*weight;
 pos+=lateral*inversesqrt(max(1.e-19,dot(lateral,lateral)))*position.x*width;
 vPos=pos;vTangent=dir;vState=state;vRest=axis;
 vDetail=vec4(position.x,y,r.w,r.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`,
    fragmentShader:
      fabric +
      diagnostics +
      /* glsl */ `
 uniform vec4 fiberQuality;
 uniform vec2 sizeUm;
 varying vec3 vPos,vTangent;
 varying vec4 vState,vDetail;
 varying vec2 vRest;
 void main(){
 if(taped(vPos.xz))discard;
 vec3 dir=normalize(vTangent);
 if(textileView>0){
 gl_FragColor=vec4(inspectTextile(vPos.xz,vState,vRest,dir.xz,true),1.);
 return;
 }
 vec3 eye=cameraPosition-vPos;
 float dist=length(eye);
 vec3 v=eye/dist;
 float y=vDetail.y,x=vDetail.x;
 float pixel=sizeUm.y*1.e-6*fiberQuality.w/max(.000001,dist);
 // Filter high-frequency reflectance and the cylindrical edge profile under a pixel.
 // Geometry, counts and dimensions stay intact including in Full Table mode.
 float lod=fiberQuality.z<.5?1.:smoothstep(.035,.48+.27*fiberQuality.z,pixel);
 float radial=sqrt(max(.0,1.-x*x));
 // A cylindrical surface normal across the width of the camera-facing ribbon.
 vec3 side=cross(dir,v);
 side*=inversesqrt(max(1.e-10,dot(side,side)));
 vec3 normal=cross(side,dir)*radial+side*x;
 float shade=1.;
 if(fiberQuality.x>.5){
 shade=mix(1.,.51+.65*y-.25*vState.z,lod);
 shade*=1.-.13*vState.z;
 }
 float glint=0.,response=.71+.36*radial;
 if(fiberQuality.y>1.5){
 vec3 halfVector=normalize(key+v);
 glint=pow(max(0.,1.-sq(dot(dir,halfVector))),11.);
 response=.5+.46*sat(dot(key,normal))+.15*sat(dot(fill,normal))+.24*radial;
 glint*=.42+.91*pow(sat(dot(normal,halfVector)),6.);
 if(fiberQuality.y>2.5){
 vec3 secondary=normalize(v+fill);
 glint+=.47*pow(sat(dot(normal,secondary)),13.)*pow(max(0.,1.-sq(dot(dir,secondary))),12.);
 float groove=sin(10.*x+16.*vDetail.z+2.7*y);
 response*=1.+.04*groove*smoothstep(3.,9.,pixel);
 }
 }
 float diffuse=.57+.48*vDetail.z+.23*vDetail.w+.14*y;
 float lit=mix(1.,diffuse*response+.29*glint,lod);
 float shadow=visibility(vPos)*edgeShade(vPos);
 float fuzz=pow(1.-abs(v.y),3.);
 vec4 wear=wearAt(vPos.xz);
 vec3 dye=tint(wear)+vec3(.003,.011,-.014)*(vDetail.z-.5);
 vec3 color=mix(tint(wear),dye,lod)*pool(vPos)*lit*shade;
 color+=mix(vec3(.11,.27,.25),vec3(.135,.16,.09),vintage)*(1.-.6*wear.g)*(.25+.13*abs(v.z))*fuzz*mix(1.,(.29+.47*glint)*response,lod);
 color+=vec3(.029,.069,.062)*glint*y*lod;
 // Bounce from neighboring strands remains measurable in the contact penumbra.
 color*=shadow+.046*lod*fuzz*(.67+.55*y);
 color+=vec3(.002,.006,.005)*glint*shade*y*lod*fuzz;
 color*=1.-.18*vState.z+.21*dot(v.xz,vState.xy);
 if(mode==9)color=mix(color*.2,vec3(1.,.32,.04)+vec3(vState.xy,0.),vState.z);
 if(mode==11)color=mix(vec3(.09,.2,.6),vec3(.2,.8,.16),sqrt(planAt(vPos.xz).a));
 gl_FragColor=vec4(color,1.);
 }`,
  });
}
