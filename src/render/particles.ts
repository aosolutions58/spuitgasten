import * as THREE from 'three';

export type PKind = 'drop' | 'puff' | 'bit' | 'spark' | 'coin';
interface Prt { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; T: number; s: number; g: number; drag: number; r: number; vr: number; floor: boolean }
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), c = new THREE.Color();

class Pool {
  mesh: THREE.InstancedMesh; a: Prt[] = []; n = 0;
  constructor(private kind: PKind, geo: THREE.BufferGeometry, mat: THREE.Material, public cap: number) {
    this.mesh = new THREE.InstancedMesh(geo, mat, cap); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0;
    for (let i = 0; i < cap; i++) this.a.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, T: 1, s: 1, g: 0, drag: 0, r: 0, vr: 0, floor: false });
  }
  spawn(color: number) { const i = this.n < this.cap ? this.n++ : Math.floor(Math.random() * this.cap); c.set(color); this.mesh.instanceColor!.setXYZ(i, c.r, c.g, c.b); return this.a[i]; }
  update(dt: number) {
    const col = this.mesh.instanceColor!.array as Float32Array;
    for (let i = 0; i < this.n; i++) {
      const o = this.a[i]; o.t += dt;
      if (o.t >= o.T) { const l = --this.n; this.a[i] = this.a[l]; this.a[l] = o; col[i * 3] = col[l * 3]; col[i * 3 + 1] = col[l * 3 + 1]; col[i * 3 + 2] = col[l * 3 + 2]; i--; continue; }
      const d = Math.exp(-o.drag * dt); o.vx *= d; o.vz *= d; o.vy = o.vy * d - o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.r += o.vr * dt;
      if (o.floor && o.y < 0.1 && o.vy < 0) { o.y = 0.1; o.vy *= -0.42; o.vx *= 0.7; o.vz *= 0.7; }
      const k = o.t / o.T; let sc = o.s;
      if (this.kind === 'puff') sc *= Math.min(1, k * 5) * (1 - Math.pow(k, 2.2)); else sc *= k > 0.65 ? (1 - k) / 0.35 : 1;
      p.set(o.x, o.y, o.z);
      if (this.kind === 'drop') { v.set(o.vx, o.vy, o.vz); const sp = v.length(); q.setFromUnitVectors(up, sp > 0.01 ? v.divideScalar(sp) : up); s.set(sc, sc * (1 + Math.min(2.2, sp * 0.13)), sc); }
      else if (this.kind === 'spark') { q.identity(); s.setScalar(sc); }
      else { q.setFromEuler(e.set(o.r, o.r * 0.7, o.r * 0.4)); if (this.kind === 'coin') q.setFromEuler(e.set(0, o.r, 0)); s.setScalar(sc); }
      this.mesh.setMatrixAt(i, m.compose(p, q, s));
    }
    this.mesh.count = this.n; this.mesh.visible = this.n > 0;
    if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true; }
  }
}
export class Particles {
  group = new THREE.Group(); private pools: Record<PKind, Pool>; amount = 1;
  constructor(coinGeo: THREE.BufferGeometry, toyMat: THREE.Material) {
    const L = new THREE.MeshLambertMaterial({ emissive: 0x556077 }), B = new THREE.MeshBasicMaterial();
    const bit = new THREE.BoxGeometry(1, 0.25, 0.7);
    this.pools = {
      drop: new Pool('drop', new THREE.IcosahedronGeometry(1, 1), B, 260), puff: new Pool('puff', new THREE.IcosahedronGeometry(1, 2), L, 220),
      bit: new Pool('bit', bit, new THREE.MeshLambertMaterial({ emissive: 0x444444 }), 220), spark: new Pool('spark', new THREE.IcosahedronGeometry(1, 0), B, 200), coin: new Pool('coin', coinGeo, toyMat, 60),
    };
    for (const k in this.pools) this.group.add(this.pools[k as PKind].mesh);
  }
  emit(k: PKind, n: number, x: number, y: number, z: number, o: { c?: number | number[]; v?: number; up?: number; s?: number; T?: number; g?: number; drag?: number; spread?: number; vz?: number; vx?: number; floor?: boolean } = {}) {
    n = n < 1 ? (Math.random() < n * this.amount ? 1 : 0) : Math.max(1, Math.round(n * this.amount));
    for (let i = 0; i < n; i++) {
      const col = Array.isArray(o.c) ? o.c[Math.floor(Math.random() * o.c.length)] : o.c ?? 0xffffff;
      const a = this.pools[k].spawn(col), th = Math.random() * 6.283, r = Math.sqrt(Math.random()), V = o.v ?? 2, sp = o.spread ?? 0.1;
      a.x = x + Math.cos(th) * r * sp; a.z = z + Math.sin(th) * r * sp; a.y = y + (Math.random() - 0.5) * sp;
      a.vx = Math.cos(th) * V * r + (o.vx ?? 0); a.vz = Math.sin(th) * V * r + (o.vz ?? 0); a.vy = (o.up ?? 2) * (0.5 + Math.random() * 0.8);
      a.t = 0; a.T = (o.T ?? 0.5) * (0.7 + Math.random() * 0.6); a.s = (o.s ?? 0.1) * (0.65 + Math.random() * 0.7); a.g = o.g ?? 9; a.drag = o.drag ?? 0.5; a.r = Math.random() * 6; a.vr = (Math.random() - 0.5) * 16; a.floor = o.floor ?? false;
    }
  }
  update(dt: number) { for (const k in this.pools) this.pools[k as PKind].update(dt); }
  clear() { for (const k in this.pools) this.pools[k as PKind].n = 0; }
}
