import * as THREE from 'three';

/** Laat de wereld naar de horizon wegbuigen: geldt voor alle materialen via project_vertex. */
export const BEND = 0.0013;
/** Voorbij CREST zakt de weg extra weg: wat ver weg is komt daardoor geleidelijk over de horizon omhoog. */
const CREST = 78, DROP = 0.0034;
const bendOf = (z: string) => `mvPosition.y -= (${BEND} * ${z} * ${z} + ${DROP} * pow(max(0.0, -${z} - ${CREST.toFixed(1)}), 2.0)) * step(0.5, -projectionMatrix[2][3]);`;
export const bendGLSL = bendOf('mvPosition.z'), bendLabelGLSL = bendOf('bz');
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;', bendGLSL + '\ngl_Position = projectionMatrix * mvPosition;');

export const U = { time: { value: 0 }, rim: { value: new THREE.Color(0xffffff) } };

/** Zacht speelgoedmateriaal met gloed, randlicht, flits bij raken en bewegende onderdelen. */
export function toy(opts: { fx?: boolean; rim?: number; transparent?: boolean } = {}) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (opts.transparent) { mat.transparent = true; }
  const rim = (opts.rim ?? 0.35).toFixed(3);
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.time; s.uniforms.uRim = U.rim;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 aG; varying float vGlow; varying float vHit; uniform float uTime;
      ${opts.fx ? 'attribute vec4 aFx;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vGlow = aG.x; vHit = 0.0;
      ${opts.fx ? `
      float part = aG.y; float ph = aFx.x; vHit = aFx.y;
      if (part > 0.5 && part < 2.5) {
        float an = sin(ph + (part > 1.5 ? 3.1416 : 0.0)) * aFx.z;
        float c = cos(an), sn = sin(an); vec2 d = vec2(position.y - aG.z, position.z);
        transformed.y = aG.z + d.x * c - d.y * sn; transformed.z = d.x * sn + d.y * c;
      } else if (part > 3.5 && part < 4.5) {
        transformed.y = aG.z + (position.y - aG.z) * (1.0 - 0.72 * clamp(vHit + step(0.985, sin(uTime * 1.3 + ph * 3.0)), 0.0, 1.0));
      } else if (part > 4.5 && part < 5.5) {
        float hh = max(0.0, position.y - aG.z);
        transformed.x += sin(uTime * 8.0 + ph + position.y * 3.2 + position.x * 2.0) * 0.13 * hh;
        transformed.z += cos(uTime * 6.5 + ph * 1.7 + position.y * 2.6) * 0.09 * hh;
        transformed.y += sin(uTime * 11.0 + ph + position.x * 5.0) * 0.07 * hh;
        vGlow *= 1.0;
      } else if (part > 5.5 && part < 6.5) {
        transformed.y = aG.z + (position.y - aG.z) * (1.0 + 0.9 * vHit + aFx.w);
      } else if (part > 6.5 && part < 7.5) {
        transformed.y += sin(uTime * 13.0 + ph) * abs(position.x) * 0.75;
      } else if (part > 8.5 && part < 9.5) {
        vec3 hc = aFx.w > 1.5 ? vec3(0.95, 0.96, 1.0) : aFx.w > 0.5 ? vec3(1.0, 0.62, 0.02) : vColor.rgb; vColor.rgb = mix(vColor.rgb, hc * (0.72 + 0.28 * smoothstep(1.0, 1.25, position.y)), step(0.5, aFx.w));
      } else if (part > 9.5) {
        vColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.3, 0.24), step(0.2, fract(aFx.w)) * 0.85);
      } else if (part > 2.5 && part < 3.5) {
        float an3 = sin(uTime * 9.0 + ph) * 0.28 * sign(position.x); vec2 d3 = vec2(position.x - sign(position.x) * 0.2, position.y - aG.z);
        transformed.x = sign(position.x) * 0.2 + d3.x * cos(an3) - d3.y * sin(an3); transformed.y = aG.z + d3.x * sin(an3) + d3.y * cos(an3);
      } else if (part > 7.5) {
        float a8 = uTime * 40.0; float cx = aG.z; float sgn = sign(position.x);
        vec2 d = vec2(position.x - sgn * cx, position.z); transformed.x = sgn * cx + d.x * cos(a8) - d.y * sin(a8); transformed.z = d.x * sin(a8) + d.y * cos(a8);
      }` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying float vHit; uniform vec3 uRim;')
      .replace('#include <opaque_fragment>', `
      float rimF = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);
      outgoingLight += uRim * rimF * ${rim} * (1.0 - vGlow) * (0.35 + 0.65 * max(0.0, normal.y));
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.06, vGlow);
      outgoingLight = mix(outgoingLight, vec3(1.0, 0.98, 0.9), vHit * 0.11);
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `toy${opts.fx ? 1 : 0}${rim}`;
  return mat;
}

/** InstancedMesh met per exemplaar extra gegevens: fase, raakflits, beweging, mond. */
export class Fx {
  mesh: THREE.InstancedMesh; fx: THREE.InstancedBufferAttribute; n = 0;
  constructor(public geo: THREE.BufferGeometry, mat: THREE.Material, public cap: number, shadow = true) {
    this.fx = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.fx.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aFx', this.fx);
    this.mesh = new THREE.InstancedMesh(geo, mat, cap); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.count = 0;
  }
  begin() { this.n = 0; }
  push(m: THREE.Matrix4, phase = 0, hit = 0, anim = 0, mouth = 0) { if (this.n >= this.cap) return; this.mesh.setMatrixAt(this.n, m); this.fx.setXYZW(this.n, phase, hit, anim, mouth); this.n++; }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.fx.needsUpdate = true; } }
}

export function gradientTexture(stops: [number, string][]) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, 256); for (const [o, s] of stops) g.addColorStop(o, s); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
