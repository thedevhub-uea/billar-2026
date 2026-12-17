import * as T from 'three';
import { common, type Globals } from './uniforms.ts';
const fragment =
  common +
  /* glsl */ `
uniform int id,textileView,faces[16];
varying vec3 worldPos;
vec3 pigment(int i,vec3 p,float aa){
 vec3 ivory=colors[0];
 if(i==0)return ivory;
 float w=clamp(aa,.0004,.09);
 float spot=smoothstep(.892-w*.45,.892+w*.45,abs(p.z));
 float stripe=i>8?smoothstep(.524-w,.524+w,abs(p.y)):0.;
 vec3 c=mix(colors[i<=8?i:i-8],ivory,max(spot,stripe));
 vec2 uv=vec2(p.x*sign(p.z),-p.y)*1.17+.5;
 uv=clamp(uv,.002,.998);
 float ink=textureLod(numberTex,(uv+vec2(float(i%4),float(i/4)))*.25,max(0.,log2(w*490.))).r;
 return mix(c,vec3(.006,.005,.004),ink*spot);
}
float panel(vec2 a,vec2 size,float blur){
 vec2 d=abs(a)-size;
 return 1.-smoothstep(-blur,blur,length(max(d,0.))+min(max(d.x,d.y),0.));
}
// Ray queries against the studio softboxes, rail line, felt, cue and other spheres.
vec3 studio(vec3 p,vec3 d,float rough){
 float blur=.014+rough*rough*.6;
 vec3 c=vec3(.033,.03,.028)+vec3(.065,.067,.07)*sat(d.y+.3);
 vec2 top=p.xz+d.xz*(1.68-p.y)/max(.001,d.y);
 vec2 l=top+vec2(.55,.65);
 float mainLight=panel(l,vec2(1.09,.36),blur*2.);
 float silk=.83+.17*cos(l.x*3.)*cos(l.y*6.);
 c+=warm*(mainLight*silk*30.+panel(top-vec2(.84,.5),vec2(.82,.122),blur*2.)*13.);
 vec2 window=p.zy+d.zy*(-3.4-p.x)/min(-.0001,d.x);
 float strips=panel(window-vec2(.2,1.14),vec2(1.6,1.2),blur*5.)*smoothstep(.012,.036,abs(fract(window.x*.93)-.5));
 c+=vec3(.72,.86,1.)*strips*5.3;
 vec2 back=p.xy+d.xy*(-3.5-p.z)/min(-.001,d.z);
 c+=vec3(1.,.72,.44)*panel(back-vec2(1.,.82),vec2(1.9,.095),blur*4.)*6.;
 vec2 side=p.zy+d.zy*(3.4-p.x)/max(.001,d.x);
 c+=vec3(.75,.86,1.)*panel(side-vec2(-.2,.73),vec2(.31,1.25),blur*3.)*5.;
 float pin=length(top-vec2(-1.28,.65));
 c+=warm*(44.*(1.-smoothstep(.067,.10+blur,pin))+1.8*exp(-pin*4.));
 if(p.y<0.)c*=.24;
 if(d.y<.09&&p.y>-.005){
 vec2 ground=p.xz+d.xz*max(0.,p.y)/max(-d.y,.0001);
 vec2 rt=(sign(d.xz)*bounds-p.xz)/(d.xz+.000001);
 float h=p.y+d.y*min(rt.x,rt.y);
 c=mix(baize*(.48+.38*sat(-d.y)),c,smoothstep(.035,.05+blur,h));
 // Ground reflections see the sphere's own shadow and the local contact occlusion.
 vec3 oc=centers[id]-vec3(ground.x,0.,ground.y);
 float penumbra=max(.002,.5*oc.y);
 float lit=smoothstep(R-penumbra,R+penumbra,length(oc-key*dot(oc,key)));
 float visibility=1.-.98*exp(-length(oc.xz)*50.-max(0.,oc.y-R)*80.);
 c=mix(c,baize*pool(vec3(ground.x,0.,ground.y))*visibility*(.28+.72*lit),1.-smoothstep(-.006,blur,h));
 }
 return c;
}
vec3 environment(vec3 p,vec3 d,float rough,float aa){
 if(reflection==0)return vec3(0.);
 vec3 c=studio(p,d,rough);
 if(reflection<2)return c;
 float best=6.;
 if(cueOn>.5){
 vec3 v=tip-p;
 float k=dot(d,shaft);
 float h=clamp((k*dot(v,d)-dot(v,shaft))/(1.-k*k+.0001),0.,1.47);
 vec3 a=v+shaft*h;float t=dot(a,d);
 if(t>0.&&length(a-d*t)<.0062+.006*h){best=t;c=h<.004?vec3(.08,.15,.25):vec3(.6,.39,.2);}
 }
 int index=-1;
 for(int i=0;i<16;i++){
 if(i==id)continue;
 vec3 oc=centers[i]-p;
 float t=dot(d,oc),b=R*R-dot(oc,oc)+t*t;
 if(b>0.&&t>0.&&t-R<best){
 float dist=t-sqrt(b);
 if(dist>0.&&dist<best){best=dist;index=i;}
 }
 }
 if(index>=0){
 vec3 q=p+d*best;
 vec3 norm=normalize(q-centers[index]);
 vec3 col=pigment(faces[index],rotateQ(norm,orient[index]),min(.1,aa*(2.+best/R)));
 c=col*(.82+1.79*sat(dot(norm,key)))+.092*studio(q,reflect(d,norm),.2);
 }
 return c;
}
void main(){
 vec3 n=normalize(worldPos-centers[id]);
 if(textileView>0){
 if(distance(cameraPosition,centers[id])<.15||abs(dot(n,normalize(cameraPosition-worldPos)))>.16)discard;
 gl_FragColor=vec4(.28,.37,.45,1.);return;
 }
 vec3 p=centers[id]+n*R;
 vec3 v=normalize(cameraPosition-p);
 vec3 local=rotateQ(n,orient[id]);
 float aa=max(length(dFdx(n)),length(dFdy(n)));
 vec3 base=pigment(faces[id],local,aa);
 vec3 blend=pow(abs(local),vec3(5.));blend/=dot(blend,vec3(1.));
 vec3 q=local*1.17+float(id)*.346;
 float scratch=dot(blend,vec3(texture(scratchTex,q.zy).r,texture(scratchTex,q.xz).r,texture(scratchTex,q.xy).r));
 float dirt=texture(noiseTex,q.xy*.41+q.z*.29).r;
 float chalk=id==0?(1.-smoothstep(.025,.146,length(local-imprint)+.067*(dirt-.5))):0.;
 float rough=.091+.031*dirt+scratch*.34+chalk*.5;
 base=mix(base,vec3(.08,.23,.47),chalk*.77);
 base=mix(base,vec3(.54,.46,.36),scratch*.16+smoothstep(.946,1.,dirt)*.23);
 vec3 d=reflect(-v,n);
 float ao=1.,light=1.;
 for(int i=0;i<16;i++){
 if(i==id)continue;
 vec3 oc=(centers[i]-p)/R;
 float r2=dot(oc,oc);
 float s=dot(n,oc)*inversesqrt(r2);
 ao*=1.-.91*sat(s+.16)/max(1.,r2);
 float h=dot(key,oc);
 if(h>0.)light*=smoothstep(.6-.29*h,1.+.45*h,length(oc-h*key));
 }
 float ndv=sat(dot(n,v)),f=.046+.954*pow(1.-ndv,5.);
 float bounce=sat(-n.y+.12)*indirect;
 float height=sat(p.y/R);
 if(centers[id].y>0.)ao*=mix(.15,1.,smoothstep(.0,.52,height));
 vec3 direct=warm*(1.04*max(0.,dot(n,key)*.81+.19)*light);
 vec3 ambient=vec3(.128,.14,.164)+vec3(.22,.235,.27)*sat(dot(n,fill))+.92*baize*bounce;
 vec3 diffuse=base*(ambient+direct)*pool(p)*ao;
 // Grazing light from the broad studio flags over the felt.
 diffuse+=base*vec3(.143,.118,.086)*bounce*ao;
 diffuse+=baize*bounce*.13*sqrt(base+.15)*smoothstep(.0,.24,height);
 if(centers[id].y<0.){
 vec3 rimLight=normalize(vec3(.37,.45,sign(p.z)));
 diffuse=base*(.13+.83*sat(dot(n,rimLight))+.22*sat(n.x))*ao;
 }
 vec3 spec=environment(p,d,rough,aa);
 float soft=smoothstep(.01,.5,height);
 vec3 color=mix(diffuse,spec*(.1+.9*ao),f*(1.-rough*.49));
 if(centers[id].y>0.)color*=.65+.35*soft;
 color+=vec3(.08,.084,.085)*pow(sat(dot(normalize(v+fill),n)),16.);

 color+=warm*(.038*pow(sat(dot(reflect(-key,n),v)),18.)+.012*scratch);
 if(mode==11)color=vec3(.15,.55,1.);
 gl_FragColor=vec4(debugSurface(color,n,rough,p),1.);
}
`;
export function resin(g: Globals, id: number) {
  return new T.ShaderMaterial({
    uniforms: { ...g, id: { value: id } },
    vertexShader: `
 varying vec3 worldPos;
 void main(){worldPos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);}`,
    fragmentShader: fragment,
  });
}
