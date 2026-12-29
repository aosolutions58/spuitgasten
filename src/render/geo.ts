import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

type V3 = [number, number, number];
export interface Opt { p?: V3; r?: V3; s?: number | V3; c: number; c2?: number; glow?: number; part?: number; pivot?: number }
/** Onderdelen die de shader laat bewegen */
export const PART = { none: 0, legL: 1, legR: 2, arm: 3, eye: 4, flame: 5, mouth: 6, wing: 7, spin: 8, helm: 9, skin: 10 };

const col = new THREE.Color(), colB = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), e = new THREE.Euler(), q = new THREE.Quaternion();

/** Voegt gekleurde basisvormen samen tot één geometrie. */
export class Geo {
  /** 1 = zuinig (decor), 2 = normaal */
  detail = 2;
  /** decor in de verte: rechte hoeken, dat zie je daar niet */
  plain = false;
  /** Rustiger kleuren: deel grijs en deel gezamenlijke tint, zodat het decor achtergrond blijft */
  calm = 0; tint = new THREE.Color(0xffffff);
  private seg(n: number) { return this.detail < 1 ? Math.max(5, Math.ceil(n * 0.62)) : n; }
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private g: number[] = []; private idx: number[] = [];
  private org = new THREE.Matrix4(); private hasOrg = false;
  /** Zet de oorsprong voor alles wat hierna komt (voor het neerzetten van decor). */
  at(x: number, y: number, z: number, ry = 0, s = 1) { this.org.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)); this.hasOrg = true; return this; }
  add(geo: THREE.BufferGeometry, o: Opt) {
    const s = o.s ?? 1, sc: V3 = typeof s === 'number' ? [s, s, s] : s;
    m.compose(v.set(...(o.p ?? [0, 0, 0])).clone(), q.setFromEuler(e.set(...(o.r ?? [0, 0, 0]))), new THREE.Vector3(...sc));
    if (this.hasOrg) m.premultiply(this.org);
    nm.getNormalMatrix(m);
    const P = geo.attributes.position, N = geo.attributes.normal, base = this.pos.length / 3;
    geo.computeBoundingBox(); const y0 = geo.boundingBox!.min.y, h = geo.boundingBox!.max.y - y0 || 1;
    for (let i = 0; i < P.count; i++) {
      col.set(o.c); if (o.c2 !== undefined) col.lerp(colB.set(o.c2), Math.min(1, Math.max(0, (P.getY(i) - y0) / h)));
      v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z); if (this.calm) { const l = col.r * 0.3 + col.g * 0.55 + col.b * 0.15, k = o.glow ? this.calm * 0.5 : this.calm; const t = this.tint, tl = t.r * 0.3 + t.g * 0.55 + t.b * 0.15 + 0.001; col.r += ((l * t.r) / tl - col.r) * k; col.g += ((l * t.g) / tl - col.g) * k; col.b += ((l * t.b) / tl - col.b) * k; }
      this.col.push(col.r, col.g, col.b);
      this.g.push(o.glow ?? 0, o.part ?? 0, o.pivot ?? 0);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(base + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) this.idx.push(base + i);
    return this;
  }
  box(w: number, h: number, d: number, o: Opt, r = 0.06, seg = 2) { if (this.plain) return this.add(new THREE.BoxGeometry(w, h, d), o); return this.add(new RoundedBoxGeometry(w, h, d, this.detail < 2 ? 1 : seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), o); }
  /** Lange stukken krijgen onderverdeling, anders buigen ze niet mee met de horizon. */
  cube(w: number, h: number, d: number, o: Opt) { return this.add(new THREE.BoxGeometry(w, h, d, 1, 1, Math.max(1, Math.round(d / 3))), o); }
  ball(r: number, o: Opt, a = 12, b = 9) { if (this.detail < 2) { a = Math.ceil(a * 0.8); b = Math.ceil(b * 0.75); } return this.add(new THREE.SphereGeometry(r, this.seg(a), Math.max(4, this.seg(b) - 1)), o); }
  dome(r: number, o: Opt, f = 0.5, a = 14, b = 6) { return this.add(new THREE.SphereGeometry(r, this.seg(a), this.detail < 1 ? 4 : b, 0, Math.PI * 2, 0, Math.PI * f), o); }
  cyl(r1: number, r2: number, h: number, o: Opt, a = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, this.seg(a)), o); }
  cone(r: number, h: number, o: Opt, a = 10) { return this.add(new THREE.ConeGeometry(r, h, a), o); }
  caps(r: number, h: number, o: Opt, a = 8) { return this.add(new THREE.CapsuleGeometry(r, h, this.detail < 2 ? 2 : 3, this.seg(a)), o); }
  torus(r: number, t: number, o: Opt, a = 14, b = 6, arc = Math.PI * 2) { if (this.detail < 2) { a = Math.ceil(a * 0.7); b = 4; } return this.add(new THREE.TorusGeometry(r, t, this.detail < 1 ? 3 : b, a, arc), o); }
  tube(pts: V3[], r: number, o: Opt, seg = 14, a = 6) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), this.seg(seg), r, this.detail < 1 ? 4 : a), o); }
  /** Druppelvormige vlam; de punt wiebelt in de shader. */
  flame(r: number, h: number, o: Opt, a = 10) {
    const N = this.detail < 2 ? 5 : 9;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= N; i++) { const t = i / N; const w = t < 0.3 ? Math.sin(((t / 0.3) * 0.62 + 0.38) * Math.PI * 0.5) : Math.pow(1 - (t - 0.3) / 0.7, 0.85) * (1 + 0.18 * Math.sin(((t - 0.3) / 0.7) * Math.PI)); pts.push(new THREE.Vector2(Math.max(0.001, r * w), t * h)); }
    return this.add(new THREE.LatheGeometry(pts, a), { glow: 0.8, part: PART.flame, pivot: o.p?.[1] ?? 0, ...o });
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aG', new THREE.Float32BufferAttribute(this.g, 3));
    g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
}
