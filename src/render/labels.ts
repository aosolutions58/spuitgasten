/** Alle cijfers en woorden in de 3D-wereld, in één of twee draw calls via een letterkaart. */
import * as THREE from 'three';
import { bendLabelGLSL } from './materials';

const CHARS = '0123456789+-×%.!KMABCDEFGHIJLNOPQRSTUVWXYZÇĞİÖŞÜ';
const CELL = 128, N = 8, INK = 86;
let atlas: THREE.CanvasTexture | null = null; const adv: Record<string, number> = {}; const cell: Record<string, number> = {};
function make() {
  if (atlas) return atlas;
  const c = document.createElement('canvas'); c.width = c.height = CELL * N; const x = c.getContext('2d')!;
  x.font = `${INK}px Spuitgasten`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  [...CHARS].forEach((ch, i) => {
    const cx = (i % N) * CELL + CELL / 2, cy = Math.floor(i / N) * CELL + 95;
    x.strokeStyle = '#1b1f4b'; x.lineWidth = 24; x.strokeText(ch, cx, cy + 4); x.lineWidth = 20; x.strokeText(ch, cx, cy);
    x.fillStyle = '#fff'; x.fillText(ch, cx, cy); adv[ch] = x.measureText(ch).width / INK; cell[ch] = i;
  });
  adv[' '] = 0.3;
  atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; return atlas;
}
const vert = `attribute vec3 iP; attribute vec4 iQ; attribute vec4 iC; varying vec2 vUv; varying vec4 vC; uniform float uN;
void main(){ vUv=(vec2(mod(iQ.w,uN),floor(iQ.w/uN))+vec2(uv.x,1.0-uv.y))/uN; vUv.y=1.0-vUv.y; vC=iC;
 vec4 mvPosition=viewMatrix*vec4(iP,1.0); float bz = mvPosition.z; mvPosition.xy+=iQ.xy+position.xy*iQ.z; ${bendLabelGLSL} vC.a *= 1.0 - smoothstep(70.0, 104.0, -bz); gl_Position=projectionMatrix*mvPosition; }`;
const frag = `uniform sampler2D map; varying vec2 vUv; varying vec4 vC; void main(){ vec4 t=texture2D(map,vUv); if(t.a*vC.a<0.02) discard; gl_FragColor=vec4(t.rgb*vC.rgb,t.a*vC.a);
 #include <colorspace_fragment>
}`;
const tmp = new THREE.Color();
export class Labels {
  mesh: THREE.Mesh; private geo = new THREE.InstancedBufferGeometry(); private p: THREE.InstancedBufferAttribute; private q: THREE.InstancedBufferAttribute; private c: THREE.InstancedBufferAttribute; private n = 0;
  constructor(depthTest: boolean, private cap = 160) {
    const pl = new THREE.PlaneGeometry(1, 1); this.geo.index = pl.index; this.geo.setAttribute('position', pl.attributes.position); this.geo.setAttribute('uv', pl.attributes.uv);
    const mk = (k: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.p = mk(3); this.q = mk(4); this.c = mk(4); this.geo.setAttribute('iP', this.p); this.geo.setAttribute('iQ', this.q); this.geo.setAttribute('iC', this.c);
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { map: { value: make() }, uN: { value: N } }, transparent: true, depthTest, depthWrite: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = depthTest ? 8 : 20;
  }
  begin() { this.n = 0; }
  text(s: string, x: number, y: number, z: number, size: number, color = 0xffffff, alpha = 1, sy = 0) {
    let w = 0; const k = size * (CELL / INK); for (const ch of s) w += (adv[ch] ?? 0) * size * 0.98;
    let cx = -w / 2; tmp.set(color);
    for (const ch of s) {
      const a = (adv[ch] ?? 0) * size * 0.98;
      if (cell[ch] !== undefined && this.n < this.cap) { this.p.setXYZ(this.n, x, y, z); this.q.setXYZW(this.n, cx + a / 2, sy, k, cell[ch]); this.c.setXYZW(this.n, tmp.r, tmp.g, tmp.b, alpha); this.n++; }
      cx += a;
    }
  }
  end() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; this.p.needsUpdate = this.q.needsUpdate = this.c.needsUpdate = true; }
}
export const fmt = (n: number) => { n = Math.max(0, Math.ceil(n)); return n < 10000 ? String(n) : n < 1e6 ? (n / 1000).toFixed(n < 1e5 ? 1 : 0).replace('.0', '') + 'K' : (n / 1e6).toFixed(1).replace('.0', '') + 'M'; };
