import type { MeshStandardMaterial } from 'three';
import { R } from '../sim/table.ts';
import type { Globals } from './uniforms.ts';

// Insert the local visibility of the pool balls into the prefiltered studio
// radiance, before the normal Three.js specular BRDF. No scene capture per frame.
export function reflectBalls(brass: MeshStandardMaterial, g: Globals) {
  brass.name = 'Vintage · latón';
  brass.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      ballCenters: g.centers,
      ballColor: g.colors,
      ballRotation: g.orient,
      reflectionMode: g.reflection,
    });
    shader.fragmentShader =
      /* glsl */ `
      uniform vec3 ballCenters[16], ballColor[9];
      uniform vec4 ballRotation[16];
      uniform int reflectionMode;
      vec3 localRadiance(vec3 base, vec3 point, vec3 N, vec3 ray, float alpha, float intensity) {
        const float radius = ${R};
        float best=1.6;
        int ball=-1;
        float weight=0.;
        vec3 hit=vec3(0.);
        for(int i=0;i<16;i++){
          vec3 center=ballCenters[i]-point;
          float d=dot(center,ray);
          if(d<=0.||d>=best||dot(center,N)<-radius) continue;
          vec3 radial=ray*d-center;
          float m2=dot(radial,radial);
          float sigma=.00045 + .62*alpha*d;
          float limit=radius+sigma;
          if(m2>limit*limit) continue;
          float coverage=1.-smoothstep(radius-sigma,limit,sqrt(m2));
          float strength=coverage * radius*radius/(radius*radius+sigma*sigma);
          if(strength<.012)continue;
          weight=strength;
          best=d;
          ball=i;
          hit=normalize(radial-ray*sqrt(max(0.,radius*radius-m2)));
        }
        if(ball<0)return base;
        vec4 q=ballRotation[ball];
        vec3 local=hit+2.*cross(q.xyz,cross(q.xyz,hit)+q.w*hit);
        vec3 paint=ballColor[ball>8?ball-8:ball];
        if(ball>8)paint=mix(paint,ballColor[0],smoothstep(.42,.64,abs(local.y)));
        paint=mix(paint,ballColor[0],smoothstep(.81,.985,abs(local.z)));
        float light=max(0.,dot(hit,vec3(-.413,.809,-.416)));
        vec3 reflected=(paint*(.48+1.65*light)+.025)*intensity;
        return mix(base,reflected,weight);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <lights_fragment_maps>',
        /* glsl */ `
      #include <lights_fragment_maps>
      #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
        if(reflectionMode>1 && envMapIntensity>0.) {
          vec3 point=cameraPosition-vViewPosition*mat3(viewMatrix);
          vec3 outward=inverseTransformDirection(geometryNormal,viewMatrix);
          vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);
          radiance=localRadiance(radiance,point,outward,ray,material.roughness*material.roughness,envMapIntensity);
        }
      #endif
    `,
      );
  };
}
