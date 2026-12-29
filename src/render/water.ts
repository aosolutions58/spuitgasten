/** Waterstralen: gebogen buizen met stromende strepen, vergroot en verlengd in de shader. */
import * as THREE from 'three';
import { bendGLSL, U } from './materials';

const vert = `attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; varying float vT; varying float vL; varying float vR; varying float vP; varying vec3 vN; uniform float uTime;
#include <fog_pars_vertex>
void main(){ float t=position.y; vT=t; vL=iB.x; vP=iC.w; vR=atan(position.z,position.x);
 float w=iB.w*(0.55+0.95*t)*(1.0+0.16*sin(t*vL*3.0-uTime*30.0+vP));
 vec3 c; c.x=iA.x+iB.y*t*t+sin(uTime*9.0+vP+t*5.0)*0.05*t; c.y=mix(iA.y,iC.x,t)+iB.z*4.0*t*(1.0-t); c.z=iA.z+ (iC.y)*t; c.x+=iC.z*t;
 vec3 pos=c+vec3(position.x*w,position.z*w,0.0); vN=vec3(position.x,position.z,0.0);
 vec4 mvPosition=viewMatrix*vec4(pos,1.0); ${bendGLSL} gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
const frag = `varying float vT; varying float vL; varying float vR; varying float vP; varying vec3 vN; uniform float uTime;
#include <fog_pars_fragment>
void main(){ float s=vT*vL; float a=sin(s*2.6-uTime*42.0+vP+sin(vR*2.0)*1.2); float b=sin(s*5.1-uTime*60.0+vP*2.0+vR*3.0);
 float foam=smoothstep(0.35,0.75,a*0.6+b*0.4+vT*0.45); float top=smoothstep(-0.2,1.0,vN.y);
 vec3 deep=vec3(0.0,0.36,0.95), cy=vec3(0.02,0.76,1.0); vec3 col=mix(deep,cy,0.35+0.65*top); col=mix(col,vec3(0.86,1.0,1.0),foam*0.85+0.35*pow(top,5.0));
 float al=mix(0.96,0.72,vT); al*=1.0-smoothstep(0.9,1.0,vT)*0.6; gl_FragColor=vec4(col,al);
 #include <colorspace_fragment>
}`;
export class Water {
  mesh: THREE.Mesh; private geo = new THREE.InstancedBufferGeometry(); private A: THREE.InstancedBufferAttribute; private B: THREE.InstancedBufferAttribute; private C: THREE.InstancedBufferAttribute; private n = 0;
  constructor(private cap = 32) {
    const cy = new THREE.CylinderGeometry(1, 1, 1, 7, 14, true); cy.translate(0, 0.5, 0); this.geo.index = cy.index; this.geo.setAttribute('position', cy.attributes.position);
    const mk = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.A = mk(); this.B = mk(); this.C = mk(); this.geo.setAttribute('iA', this.A); this.geo.setAttribute('iB', this.B); this.geo.setAttribute('iC', this.C);
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.time }, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  begin() { this.n = 0; }
  /** van (x,y,z) naar lengte len vooruit, eindhoogte y1, dx zijwaarts, bend = slepende bocht */
  push(x: number, y: number, z: number, len: number, y1: number, width: number, bend = 0, arc = 0.5, dx = 0, phase = 0) {
    if (this.n >= this.cap) return; const i = this.n++; this.A.setXYZW(i, x, y, z, 0); this.B.setXYZW(i, len, bend, arc, width); this.C.setXYZW(i, y1, -len, dx, phase);
  }
  end() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true; }
}
/** Schaduwvlekken, gloed en waarschuwingen op de grond. */
export class Decals {
  mesh: THREE.InstancedMesh; private a: THREE.InstancedBufferAttribute; private n = 0; private m = new THREE.Matrix4(); private c = new THREE.Color();
  constructor(private cap = 200, over = false) {
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); g.setAttribute('aD', this.a);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !over, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uTime: U.time },
      vertexShader: `attribute vec4 aD; varying vec2 vU; varying vec4 vD; varying vec3 vC; varying vec2 vS; void main(){ vU=uv*2.0-1.0; vD=aD; vC=instanceColor; vS=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz)); vec4 mvPosition=viewMatrix*instanceMatrix*vec4(position,1.0); ${bendGLSL} gl_Position=projectionMatrix*mvPosition; }`,
      fragmentShader: `varying vec2 vU; varying vec4 vD; varying vec3 vC; varying vec2 vS; uniform float uTime;
      void main(){ float a=0.0; vec3 c=vC; float r=length(vU);
       if(vD.x<0.5){ a=vD.z*smoothstep(1.0,0.1,r); }
       else if(vD.x<1.5){ float p=vD.y; float ring=smoothstep(0.80,0.84,r)*smoothstep(1.0,0.96,r); float fill=step(r,p*0.84); float dash=step(0.35,fract(atan(vU.y,vU.x)*1.9099+uTime*0.8)); a=ring*1.0+fill*0.42+(1.0-ring)*step(r,0.84)*0.28; c=mix(vC,vec3(1.0,0.95,0.4),ring*(1.0-dash)); a*=0.88+0.12*sin(uTime*20.0*(0.4+p)); }
       else { float p=vD.y; vec2 d=(1.0-abs(vU))*vS*0.5; float e=min(d.x,d.y); float edge=1.0-smoothstep(0.08,0.14,e); float st=step(0.5,fract((vU.x*vS.x+vU.y*vS.y)*0.35+uTime*1.2)); a=edge*0.95+0.24+st*0.26*(0.5+p); a*=0.86+0.14*sin(uTime*18.0*(0.4+p)); }
       if(a<0.01) discard; gl_FragColor=vec4(c,a);
       #include <colorspace_fragment>
      }` });
    this.mesh = new THREE.InstancedMesh(g, mat, cap); this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); this.mesh.frustumCulled = false; this.mesh.renderOrder = over ? 6 : 1; this.mesh.count = 0;
  }
  begin() { this.n = 0; }
  push(type: 0 | 1 | 2, x: number, z: number, w: number, d: number, color: number, p = 0, alpha = 0.4) { if (this.n >= this.cap) return; const i = this.n++; this.m.makeScale(w, 1, d).setPosition(x, 0.03 + (type ? 0.02 : 0), z); this.mesh.setMatrixAt(i, this.m); this.c.set(color); this.mesh.instanceColor!.setXYZ(i, this.c.r, this.c.g, this.c.b); this.a.setXYZW(i, type, p, alpha, 0); }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true; this.a.needsUpdate = true; }
}
