/** Tekent de toestand van de simulatie. Bevat geen spelregels. */
import * as THREE from 'three';
import { CFG } from '../config';
import { t } from '../i18n';
import { slot, solid, visible, type Sim } from '../sim/sim';
import type { Gate, GateDef, MobKind, SimEvent, Zone } from '../sim/types';
import { bendGLSL, Fx, gradientTexture, toy, U } from './materials';
import { fmt, Labels } from './labels';
import * as M from './models';
import { Particles } from './particles';
import { Decals, Water } from './water';
import { buildStrip, CHUNK, CHUNKS, moodOf, sfeer, STRIP, type Sfeer } from './worlds';

const FIRE = [0xffd83a, 0xff8a1c, 0xff4a1e], CONF = [0xff4a5e, 0xffd23a, 0x35d06a, 0x2fb8ff, 0xb06aff, 0xffffff], WATER = [0x35d0ff, 0x8cecff, 0xdffaff], WOOD = [0xc98544, 0xa9672f, 0xe0aa72];
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
const mat = (x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy = sx, sz = sx) => m4.compose(P.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), S.set(sx, sy, sz));
const clampA = (v: number) => Math.max(-3, Math.min(3, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

interface GateView { id: number; root: THREE.Group; side: { g: THREE.Group; frame: THREE.Mesh; panel: THREE.Mesh; lock: THREE.Group; pop: number; vel: number; gone: number }[]; used: boolean }
interface Member { x: number; s: number; vs: number; ph: number }
interface Pop { s: string; x: number; y: number; z: number; t: number; T: number; size: number; c: number }
interface Fall { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; r: number; vr: number }
export type Mode = 'home' | 'play';

export class View {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(56, 0.5, 0.5, 150);
  particles: Particles; reduced = false; mode: Mode = 'home';
  private sun = new THREE.DirectionalLight(); private hemi = new THREE.HemisphereLight();
  private world = -1; private mood = -1; private lucht!: Sfeer; private bogen: THREE.Mesh[] = []; private boogGeo: (THREE.BufferGeometry | null)[] = [null, null, null, null, null]; private far: (THREE.BufferGeometry[] | null)[] = [null, null, null, null, null]; private skies = new Map<string, THREE.Texture>(); private strips: THREE.Mesh[] = []; private stripGeo: (THREE.BufferGeometry[] | null)[] = [null, null, null, null, null];
  private toyMat = toy({ fx: false, rim: 0.12 }); private fxMat = toy({ fx: true, rim: 0.4 });
  private crew!: Fx; private crewHi: Fx; private crewLo: Fx; private crewSh: Fx; private mobFx: Record<MobKind, Fx>; private weg: { blok: Fx; schuif: Fx }[] = []; private folk: Fx[] = []; private munt: Fx; private saved: { x: number; z: number; t: number; k: number }[] = []; private boss: Fx | null = null; private bossKey = ''; private bossFx = new Map<string, Fx>();
  private hyd: Fx; private dro: Fx; private balls: Fx; private rollers: Fx; private snowRollers: Fx;
  private labels!: Labels; private over!: Labels; private water = new Water(28); private decals = new Decals(190); private marks = new Decals(12, true);
  private gates: GateView[] = []; private finish: THREE.Mesh;
  private members: Member[] = []; private pops: Pop[] = []; private falls: Fall[] = [];
  private mobScale = new Map<number, number>();
  private camX = 0; private camPos = new THREE.Vector3(0, 9, 10); private camLook = new THREE.Vector3(); private camBlend = 0; private shake = 0; private intro = 1; private introT = 0; private warmed = new Set<string>(); private wantQ = 2;
  private flashPanel = 0; private countPop = 0; private run = 0; private lean = 0; private bossIn = 0; private bossDie = -1; private bossWind = 0; private cheer = 0; private t = 0; private pr = 1; private maxVis = 60; quality = 3; private sprayT = 0; 
  onLand: ((k: string) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    const sc = this.scene; sc.add(this.sun, this.sun.target, this.hemi, this.cam);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); const c = this.sun.shadow.camera; c.left = -7.5; c.right = 7.5; c.top = 17; c.bottom = -8; c.near = 1; c.far = 50; this.sun.shadow.bias = -0.0012; this.sun.shadow.normalBias = 0.03; this.sun.shadow.intensity = 0.55;
    const add = (f: Fx) => { sc.add(f.mesh); return f; };
    this.crewHi = add(new Fx(M.firefighter(2), this.fxMat, 46, false)); this.crewLo = add(new Fx(M.firefighter(0), this.fxMat, 90, false)); this.crew = this.crewHi; this.crewSh = add(new Fx(M.crewShadow(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 62));
    this.mobFx = { vlam: add(new Fx(M.vlam(), this.fxMat, 70)), vonk: add(new Fx(M.vonk(), this.fxMat, 40)), groot: add(new Fx(M.groot(), this.fxMat, 12)), olie: add(new Fx(M.olie(), this.fxMat, 20)), vogel: add(new Fx(M.vogel(), this.fxMat, 20)), lasser: add(new Fx(M.lasser(), this.fxMat, 10)), sneeuwbal: add(new Fx(M.sneeuwbal(), this.fxMat, 10)), vat: add(new Fx(M.vat(), this.fxMat, 14)), spuwer: add(new Fx(M.spuwer(), this.fxMat, 12)), blok: null!, schuif: null! };
    for (let w = 1; w <= 5; w++) this.weg.push({ blok: new Fx(M.blok(w), this.fxMat, 8), schuif: new Fx(M.kar(w), this.fxMat, 6) }); this.useWorld(0);
    this.folk = [M.bewoner(0xff5a8a, 0x5a3220, true), M.bewoner(0x2fb39a, 0x2a2030), M.bewoner(0xffb02e, 0xd8572a)].map((g) => add(new Fx(g, this.fxMat, 14))); this.munt = add(new Fx(M.coin(), this.fxMat, 60, false));
    this.hyd = add(new Fx(M.hydrant(), this.fxMat, 4)); this.dro = add(new Fx(M.drone(), this.fxMat, 4)); this.balls = add(new Fx(M.fireball(), this.fxMat, 12, false)); this.rollers = add(new Fx(M.roller(), this.fxMat, 8)); this.snowRollers = this.mobFx.sneeuwbal;
    this.particles = new Particles(M.coin(), this.toyMat); sc.add(this.particles.group, this.water.mesh, this.decals.mesh, this.marks.mesh);
    this.finish = new THREE.Mesh(M.finish(), this.toyMat); this.finish.castShadow = true; sc.add(this.finish);
    for (let i = 0; i < CFG.crew.maxVisible; i++) this.members.push({ x: 0, s: 0, vs: 0, ph: Math.random() * 6.28 });
    this.buildGates();
  }
  /** Pas aanroepen als het lettertype geladen is. */
  initLabels() { this.labels = new Labels(true); this.over = new Labels(false, 90); this.scene.add(this.labels.mesh, this.over.mesh); }

  private buildGates() {
    const frameG = M.gateFrame(), wood = M.barricade(), lock = M.padlock(), pl = new THREE.PlaneGeometry(1, 1, 1, 1); pl.translate(0, 0.5, 0);
    for (let i = 0; i < 8; i++) {
      const root = new THREE.Group(); root.visible = false; const side: GateView['side'] = [];
      for (let s = 0; s < 2; s++) {
        const g = new THREE.Group(); const fm = toy({ rim: 0.3 }); const frame = new THREE.Mesh(frameG, fm); frame.castShadow = true;
        const panel = new THREE.Mesh(pl, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.time, uC: { value: new THREE.Color() }, uHit: { value: 0 } },
          vertexShader: `varying vec2 vU; varying float vF; void main(){ vU=uv; vec4 mvPosition=modelViewMatrix*vec4(position,1.0); vF=1.0-smoothstep(62.0,112.0,-mvPosition.z); ${bendGLSL} gl_Position=projectionMatrix*mvPosition; }`,
          fragmentShader: `varying vec2 vU; varying float vF; uniform float uTime; uniform vec3 uC; uniform float uHit; void main(){ float st=smoothstep(0.42,0.5,abs(fract((vU.x+vU.y*1.4)*1.6-uTime*0.35)-0.5)*1.0); float ed=smoothstep(0.36,0.5,max(abs(vU.x-0.5),abs(vU.y-0.5))); vec3 c=mix(uC*0.82,uC*1.15+0.1,vU.y); c=mix(c,vec3(1.0),st*0.16+ed*0.25+uHit*0.4); gl_FragColor=vec4(c,(0.70+0.2*ed+uHit*0.1)*vF);
          #include <colorspace_fragment>
          }` })); panel.scale.set(3, 2.35, 1); panel.position.y = 0.1; panel.renderOrder = 3;
        const lg = new THREE.Group(); const w = new THREE.Mesh(wood, this.toyMat); w.castShadow = true; const pk = new THREE.Mesh(lock, this.toyMat); pk.position.set(0, 1.72, 0.32); lg.add(w, pk); lg.position.z = 0.25;
        g.add(frame, panel, lg); root.add(g); side.push({ g, frame, panel, lock: lg, pop: 0, vel: 0, gone: 0 });
      }
      this.scene.add(root); this.gates.push({ id: -1, root, side, used: false });
    }
  }

  /** Versperringen en karren horen bij de wereld; alleen die van nu staan in de scène. */
  private useWorld(i: number) { const o = this.mobFx.blok as Fx | null; if (o) this.scene.remove(this.mobFx.blok.mesh, this.mobFx.schuif.mesh); this.mobFx.blok = this.weg[i].blok; this.mobFx.schuif = this.weg[i].schuif; this.scene.add(this.mobFx.blok.mesh, this.mobFx.schuif.mesh); }
  setWorld(w: number, mood: number) {
    const i = w - 1; if (i === this.world && mood === this.mood) return; const nieuw = i !== this.world; this.world = i; this.mood = mood; const W = this.lucht = sfeer(i, mood);
    const key = i + '-' + mood; if (!this.skies.has(key)) this.skies.set(key, gradientTexture(W.sky)); this.scene.background = this.skies.get(key)!; this.scene.fog = new THREE.Fog(W.fog, W.near, W.far);
    this.sun.color.set(W.sun); this.sun.intensity = W.sunI; this.hemi.color.set(W.hemiS); this.hemi.groundColor.set(W.hemiG); this.hemi.intensity = W.hemiI; U.rim.value.set(W.rim);
    if (!nieuw) return; this.useWorld(i);
    for (const s of this.strips) this.scene.remove(s); for (const b of this.bogen) this.scene.remove(b);
    const bg = this.boogGeo[i] ?? (this.boogGeo[i] = M.boog(w)); this.bogen = [0, 1].map(() => { const b = new THREE.Mesh(bg, this.toyMat); b.castShadow = true; this.scene.add(b); return b; });
    const geo = this.stripGeo[i] ?? (this.stripGeo[i] = buildStrip(i)); this.far[i] ??= buildStrip(i, 0);
    this.strips = Array.from({ length: CHUNKS * 3 }, (_, n) => { const s = new THREE.Mesh(geo[n % CHUNKS], this.toyMat); s.receiveShadow = true; this.scene.add(s); return s; });
  }

  /** Klaarzetten voor een nieuw potje of het startscherm. */
  reset(sim: Sim, mode: Mode) {
    this.mode = mode; this.setWorld(sim.level.world, moodOf(sim.level.id)); this.saved = []; this.pops = []; this.falls = []; this.particles.clear(); this.mobScale.clear();
    this.members.forEach((o, i) => { o.x = sim.x + slot(i).x; o.s = i < visible(sim.count) ? 1 : 0; o.vs = 0; });
    this.gates.forEach((g) => { g.used = false; g.id = -1; g.root.visible = false; });
    this.bossIn = 0; this.introT = mode === 'home' ? 0 : 0.45; this.intro = mode === 'home' ? 0 : this.reduced ? 1 : 0.3; this.applyQuality(); this.bossDie = -1; this.bossWind = 0; this.shake = 0; this.cheer = 0; this.camBlend = 0; this.camX = sim.x; this.countPop = 0;
    const b = sim.level.end.t; this.bossKey = b === 'wave' ? '' : b === 'boss' ? 'b' + sim.level.world : 'm' + sim.level.end.kind + sim.level.world; if (this.bossKey) this.ensureBoss(this.bossKey);
    this.finish.visible = b === 'wave'; this.finish.position.set(0, 0, -sim.level.length - 0.5);
    this.snap = true; this.warm(sim.level.world + this.bossKey);
  }
  /** Doorgaan na verlies: de ploeg springt weer tevoorschijn. */
  revive(sim: Sim) { this.falls = []; this.countPop = 1; this.cheer = 0; this.members.forEach((o, i) => { o.x = sim.x + slot(i).x; o.s = 0; o.vs = 0; }); this.particles.emit('puff', 24, sim.x, 0.6, -sim.z, { v: 5, up: 3, s: 0.5, T: 0.7, g: -1, drag: 3, spread: 0.8 }); this.particles.emit('spark', 24, sim.x, 0.8, -sim.z, { c: WATER, v: 6, up: 7, s: 0.12, T: 0.8, g: 10 }); }
  /** Van startscherm naar spel zonder wissel: dezelfde ploeg, de camera zwaait erachter. */
  begin() { this.mode = 'play'; this.introT = this.reduced ? 1 : 0; this.countPop = 1; }
  /**
   * Tekent alles één keer onzichtbaar vooraf, zodat shaders en modellen al klaarstaan.
   * Het gewone beeld volgt in dezelfde beurt, dus hier is niets van te zien.
   */
  private warm(key: string) {
    if (this.warmed.has(key)) return; this.warmed.add(key); const undo: (() => void)[] = [];
    this.scene.traverse((o) => { const v = o.visible, c = o.frustumCulled, m = o as THREE.InstancedMesh; undo.push(() => { o.visible = v; o.frustumCulled = c; }); o.visible = true; o.frustumCulled = false; if (m.isInstancedMesh && !m.count) { m.setMatrixAt(0, m4.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; m.count = 1; undo.push(() => { m.count = 0; }); } const ig = (o as THREE.Mesh).geometry as THREE.InstancedBufferGeometry; if (ig?.isInstancedBufferGeometry && !ig.instanceCount) { ig.instanceCount = 1; undo.push(() => { ig.instanceCount = 0; }); } });
    // de eerste keer kent de renderer de lampen nog niet bij de schaduwen, daarom dan twee keer
    for (let k = this.warmed.size > 1 ? 1 : 2; k--;) this.renderer.render(this.scene, this.cam); for (const f of undo) f();
  }
  private snap = true;
  private ensureBoss(k: string) {
    if (!this.bossFx.has(k)) { const geo = k[0] === 'm' ? M.miniBaas(+k[1], +k[2]) : [M.bossGebouw, M.bossSchip, M.bossSneeuw, M.bossBoom, M.bossFabriek][+k[1] - 1](); const f = new Fx(geo, this.fxMat, 1); f.mesh.receiveShadow = true; this.scene.add(f.mesh); this.bossFx.set(k, f); }
    this.boss = this.bossFx.get(k)!;
  }

  resize(w: number, h: number) { this.renderer.setPixelRatio(this.pr); this.renderer.setSize(w, h, false); this.cam.aspect = w / h; const half = 0.262; this.cam.fov = THREE.MathUtils.clamp((Math.atan(half / this.cam.aspect) * 360) / Math.PI, 52, 68); this.cam.updateProjectionMatrix(); }
  /** Tijdens het spelen verandert alleen de scherpte; schaduw en aantallen wisselen pas bij een nieuw potje. */
  setQuality(l: number, now = true) { this.wantQ = this.quality = l; const d = window.devicePixelRatio || 1; this.pr = [Math.min(d, 0.9), Math.min(d, 1.2), Math.min(d, 1.6), Math.min(d, 2)][l]; if (now) this.applyQuality(); this.resize(window.innerWidth, window.innerHeight); }
  private applyQuality() {
    const l = this.wantQ; const was = this.sun.castShadow; const d = window.devicePixelRatio || 1;
    this.sun.castShadow = l >= 1; if (was !== this.sun.castShadow) this.warmed.clear(); const ms = l >= 3 ? 1024 : 768; if (this.sun.shadow.mapSize.x !== ms) { this.sun.shadow.mapSize.set(ms, ms); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.maxVis = l >= 2 ? 60 : l === 1 ? 44 : 30; this.particles.amount = [0.35, 0.6, 0.85, 1][l] * (this.reduced ? 0.6 : 1); void d;
  }
  addShake(a: number) { if (!this.reduced) this.shake = Math.min(1, this.shake + a); }
  pop(s: string, x: number, y: number, z: number, c = 0xffffff, size = 0.8, T = 0.95) { if (this.pops.length > 14) this.pops.shift(); const l = this.pops[this.pops.length - 1]; if (l && l.t < 0.45 && size > 0.8 && l.size > 0.8 && Math.abs(l.x - x) < 1.5 && l.y + 1.2 > y) y = l.y + 1.1; this.pops.push({ s, x, y, z, t: 0, T, size, c }); }

  handle(ev: SimEvent, sim: Sim) {
    const E = this.particles;
    switch (ev.e) {
      case 'gate': {
        const c = this.gateColor(ev.g), sg = this.gates.find((g) => g.id === ev.id); if (sg) { sg.side[ev.side].gone = 0.001; sg.side[1 - ev.side].gone = -0.001; }
        E.emit('bit', 26, ev.x, 1.3, -ev.z, { c: [c, 0xffffff, c], v: 4.5, up: 5, s: 0.17, T: 0.8, g: 13, spread: 1.4, vz: -4 });
        E.emit('spark', 12, ev.x, 1.2, -ev.z, { c: [0xffffff, c], v: 5, up: 3, s: 0.09, T: 0.5, g: 4, spread: 1.2, vz: -5 });
        const d = ev.to - ev.from; const s = ev.g.k === 'rate' ? t('gate.rate') + '!' : ev.g.k === 'power' ? t('gate.power') + '!' : ev.g.k === 'mul' ? '×' + ev.g.v : (d >= 0 ? '+' : '-') + fmt(Math.abs(d));
        this.pop(s, sim.x, 3.1, -ev.z - 1.4, ev.good ? (ev.g.k === 'add' ? 0x9dff8a : ev.g.k === 'mul' ? 0xa9dcff : 0xffe25a) : 0xff8a8a, 1.35, 1.0); this.countPop = 1; if (!ev.good) this.addShake(0.35);
        if (ev.good) for (let i = 0; i < visible(ev.from); i++) this.members[i].vs += 4; break;
      }
      case 'gatehit': E.emit('drop', 2, ev.x, 0.75, -ev.z + 0.3, { c: WATER, v: 2.4, up: 1.6, s: 0.06, T: 0.3, vz: 2.5 }); break;
      case 'unlock': E.emit('bit', 26, ev.x, 1.2, -ev.z + 0.4, { c: WOOD, v: 4, up: 6, s: 0.34, T: 1.1, g: 15, spread: 1.3, vz: 2, floor: true }); E.emit('spark', 16, ev.x, 1.4, -ev.z + 0.5, { c: [0xffe26a, 0xffffff], v: 5, up: 4, s: 0.1, T: 0.6, g: 5 }); this.addShake(0.25); { const g = this.gates.find((k) => k.id === ev.id); if (g) g.side[ev.side].vel = 7; } break;
      case 'lockfail': E.emit('bit', 22, ev.x, 1.2, -ev.z, { c: WOOD, v: 4, up: 5, s: 0.34, T: 1, g: 15, spread: 1.3, floor: true }); this.addShake(0.5); { const g = this.gates.find((k) => k.id === ev.id); if (g) { g.side[ev.side].gone = 0.001; g.side[1 - ev.side].gone = -0.001; } } break;
      case 'mobhit': { const y = ev.k === 'groot' ? 1.2 : ev.k === 'vogel' ? 1.1 : 0.6; E.emit('drop', 2, ev.x, y, -ev.z + 0.4, { c: WATER, v: 2.4, up: 2.6, s: 0.07, T: 0.35, vz: 2 }); E.emit('puff', 0.5, ev.x, y, -ev.z + 0.2, { v: 0.6, up: 1.8, s: 0.2, T: 0.5, g: -1.5 }); break; }
      case 'mobdead': {
        const big = ev.k === 'groot' ? 2.4 : 1, y = ev.k === 'vogel' ? 1.1 : 0.5 * big; if (ev.k === 'vat') break;
        E.emit('puff', 6 * big, ev.x, y, -ev.z, { c: ev.k === 'olie' ? [0xcab8ea, 0xffffff] : [0xffffff, 0xeaf6ff], v: 1.5 * big, up: 2.2, s: 0.34 * Math.sqrt(big), T: 0.75, g: -1.2, drag: 2, spread: 0.3 * big });
        E.emit('spark', 4 * big, ev.x, y, -ev.z, { c: ev.k === 'lasser' ? [0x8ae0ff, 0x4a7aff] : FIRE, v: 3, up: 3.5, s: 0.09, T: 0.5, g: 6 }); if (big > 1) this.addShake(0.25); break;
      }
      case 'contact': if (ev.k === 'blok' || ev.k === 'schuif') { E.emit('bit', 16, ev.x, 0.9, -ev.z + 0.4, { c: [0xff3b3b, 0xffffff, 0xffb02e], v: 4, up: 5, s: 0.24, T: 0.9, g: 14, spread: 0.9, floor: true }); E.emit('puff', 8, ev.x, 0.4, -ev.z, { v: 3, up: 1.6, s: 0.3, T: 0.5, g: 0 }); } else if (ev.k === 'sneeuwbal') E.emit('puff', 10, ev.x, 0.7, -ev.z, { v: 3, up: 3, s: 0.3, T: 0.7, g: 5 }); else { E.emit('spark', 10, ev.x, 0.6, -ev.z, { c: FIRE, v: 4, up: 4, s: 0.11, T: 0.5 }); E.emit('puff', 4, ev.x, 0.6, -ev.z, { c: 0xffd9b8, v: 1.5, up: 2, s: 0.3, T: 0.6, g: -1 }); } this.addShake(ev.k === 'groot' || solid(ev.k) ? 0.5 : 0.18); break;
      case 'lost': {
        for (const i of ev.slots) { if (this.falls.length > 26) break; const o = this.members[i]; this.falls.push({ x: o.x, y: 0.1, z: -(sim.z + slot(i).z), vx: (Math.random() - 0.5) * 6 + Math.sign(o.x - ev.x) * 1.5, vy: 4.5 + Math.random() * 3.5, vz: 3 + Math.random() * 4, t: 0, r: 0, vr: (Math.random() - 0.5) * 16 }); if (i < visible(sim.count)) { o.s = 0; o.vs = 0; } }
        if (ev.n > 0 && this.mode === 'play') { const l = this.lossPop; if (l && l.t < 0.45 && this.pops.includes(l)) { this.lossN += ev.n; l.s = '-' + fmt(this.lossN); l.t = Math.min(l.t, 0.12); } else { this.lossN = ev.n; this.pop('-' + fmt(ev.n), sim.x + 1.1, 2.5, -sim.z - 0.6, 0xff8080, 0.95); this.lossPop = this.pops[this.pops.length - 1]; } } this.countPop = Math.max(this.countPop, 0.5); break;
      }
      case 'blast': E.emit('puff', 16, ev.x, 0.8, -ev.z, { c: [0xffffff, 0xffd9a0, 0xffb060], v: 5, up: 3.5, s: 0.6, T: 0.8, g: -1, drag: 3, spread: 0.8 }); E.emit('spark', 24, ev.x, 0.8, -ev.z, { c: FIRE, v: 8, up: 7, s: 0.14, T: 0.7, g: 10 }); E.emit('bit', 9, ev.x, 0.8, -ev.z, { c: [0xc81f2a, 0xff6a5a], v: 6, up: 7, s: 0.3, T: 1, g: 14, floor: true }); this.addShake(0.6); break;
      case 'item':
        if (ev.k === 'munt') { E.emit('spark', 5, ev.x, 0.7, -ev.z, { c: [0xffe26a, 0xffffff], v: 2.4, up: 3, s: 0.07, T: 0.4, g: 5, vz: -9 }); break; }
        if (ev.k === 'bewoner') { E.emit('spark', 9, ev.x, 1, -ev.z, { c: [0xff7aa8, 0xffffff, 0x9dff8a], v: 3, up: 4, s: 0.09, T: 0.6, g: 5, vz: -8 }); this.pop('+' + fmt(ev.v), ev.x, 2.2, -ev.z - 1, 0x9dff8a, 0.75, 0.8); this.saved.push({ x: ev.x, z: ev.z, t: 0, k: Math.round(ev.z) % 3 }); this.countPop = Math.max(this.countPop, 0.6); break; }
        E.emit('spark', 18, ev.x, 1, -ev.z, { c: [0xffe26a, 0xffffff, 0x6ae0ff], v: 4, up: 5, s: 0.1, T: 0.7, g: 6 }); this.pop(t(ev.k === 'kraan' ? 'item.hydrant' : 'item.drone'), sim.x, 2.9, -ev.z - 1, 0xffe25a, 0.85, 1.3); break;
      case 'warn': this.bossWind = 1; break;
      case 'land': {
        const z = ev.z; if (z.k === 'ball') { E.emit('spark', 16, z.x, 0.3, -z.z, { c: FIRE, v: 5, up: 5, s: 0.13, T: 0.55, g: 9 }); E.emit('puff', 7, z.x, 0.3, -z.z, { c: [0xffe2c0, 0xffffff], v: 3, up: 1.6, s: 0.36, T: 0.6, g: -1, drag: 3 }); this.addShake(ev.n ? 0.45 : 0.2); }
        else { for (let i = 0; i < 5; i++) E.emit('spark', 6, z.x + (Math.random() - 0.5) * z.r, 0.4, -sim.z + 3 - i * 2, { c: FIRE, v: 4, up: 5, s: 0.13, T: 0.5 }); E.emit('puff', 10, z.x, 0.4, -sim.z, { c: [0xffe2c0, 0xffffff], v: 4, up: 2, s: 0.42, T: 0.7, g: -1, drag: 2 }); this.addShake(0.5); }
        this.onLand?.(z.k); break;
      }
      case 'bossin': this.bossIn = 0.001; this.addShake(0.7); break;
      case 'bosshit': E.emit('drop', 2, ev.x, 1.7 + Math.random() * 1.6, -(sim.boss!.z - 1.8), { c: WATER, v: 3, up: 3, s: 0.09, T: 0.4, vz: 3 }); if (Math.random() < 0.6) E.emit('puff', 1, ev.x, 2 + Math.random(), -(sim.boss!.z - 1.6), { v: 0.8, up: 2.4, s: 0.32, T: 0.7, g: -1.5, vz: 1 }); break;
      case 'enrage': this.addShake(0.6); break;
      case 'bossdead': this.bossDie = 0; this.addShake(1); E.emit('puff', 60, 0, 2.6, -sim.boss!.z, { v: 7, up: 4, s: 1.15, T: 1.9, g: -1.3, drag: 1.6, spread: 2.4 }); E.emit('spark', 50, 0, 3, -sim.boss!.z, { c: FIRE, v: 9, up: 9, s: 0.17, T: 1.1, g: 9, spread: 2 }); this.confetti(sim, sim.level.end.t === 'boss' ? 110 : 50); if (sim.level.end.t === 'boss') E.emit('coin', 46, 0, 5, -sim.boss!.z + 3, { v: 5, up: 10, s: 1.25, T: 2.6, g: 12, spread: 2, vz: 3.5, floor: true }); break;
      case 'win': this.cheer = 0.001; if (!sim.boss) { this.confetti(sim, 90); this.addShake(0.3); } break;
      case 'lose': this.addShake(0.8); break;
    }
  }
  private lossPop: Pop | null = null; private lossN = 0;
  private confetti(sim: Sim, n: number) { for (const s of [-1, 1]) this.particles.emit('bit', n / 2, s * 3.2, 1, -sim.z - 4, { c: CONF, v: 3.4, up: 11, s: 0.19, T: 2.6, g: 7, drag: 0.9, vx: -s * 2.5, spread: 0.6 }); }
  private gateColor(g: GateDef): number { return g.k === 'add' ? (g.v >= 0 ? 0x1fcf5a : 0xff2f55) : g.k === 'mul' ? 0x3a7bff : g.k === 'lock' ? 0x8a5a3a : 0xffae12; }
  private gateText(g: GateDef): [string, string] { return g.k === 'add' ? [(g.v >= 0 ? '+' : '-') + fmt(Math.abs(g.v)), ''] : g.k === 'mul' ? ['×' + g.v, ''] : g.k === 'rate' ? ['+' + Math.round(g.v * 100) + '%', t('gate.rate')] : g.k === 'power' ? ['+' + Math.round(g.v * 100) + '%', t('gate.power')] : [fmt(g.v), '']; }

  private drawGates(sim: Sim, dt: number) {
    for (const v of this.gates) v.used = false;
    for (const g of sim.gates) {
      let v = this.gates.find((k) => k.id === g.id); if (!v) { v = this.gates.find((k) => k.id === -1); if (!v) continue; v.id = g.id; for (const s of v.side) { s.pop = 0; s.vel = 0; s.gone = 0; } }
      v.used = true; v.root.visible = true; v.root.position.z = -g.z;
      for (let i = 0 as 0 | 1; i < 2; i++) this.drawSide(v, g, i as 0 | 1, dt, sim);
    }
    for (const v of this.gates) if (!v.used) { v.id = -1; v.root.visible = false; }
  }
  private drawSide(v: GateView, g: Gate, i: 0 | 1, dt: number, sim: Sim) {
    const s = v.side[i], d = i ? g.r : g.l, H = CFG.road.half; const a = i ? g.div : -H, b = i ? H : g.div, w = b - a, cx = (a + b) / 2;
    s.vel += (-s.pop * 260 - s.vel * 17) * dt; s.pop += s.vel * dt; if (g.hit[i] > 0.95) s.vel += 1.1;
    let k = 1 + s.pop, al = 1, y = 0; if (s.gone > 0) { s.gone += dt * 4; k *= 1 + s.gone * 0.55; al = Math.max(0, 1 - s.gone); } else if (s.gone < 0) { s.gone -= dt * 4; al = Math.max(0, 1 + s.gone); y = -(1 - al) * 1.5; }
    s.g.visible = al > 0.01; s.g.position.set(cx, y, 0); const kk = Math.max(0.01, k * (s.gone ? Math.min(1, al * 2) : 1)); s.g.scale.set((w / 3.3) * (s.gone > 0 ? kk : 1 + s.pop * 0.35), kk, 1);
    if (al <= 0.01) return;
    const c = this.gateColor(d); const fm = s.frame.material as THREE.MeshLambertMaterial; fm.color.set(c); const u = (s.panel.material as THREE.ShaderMaterial).uniforms; u.uC.value.set(c); u.uHit.value = Math.max(g.hit[i] * 0.55, s.gone > 0 ? 0.9 : 0);
    const lock = d.k === 'lock'; s.lock.visible = lock; s.panel.visible = !lock;
    if (lock) { s.lock.rotation.z = g.hit[i] > 0 ? Math.sin(this.t * 60) * 0.02 * g.hit[i] : 0; }
    if (g.done) return;
    const [txt, sub] = this.gateText(d); const z = -g.z + 0.8, bump = 1 + Math.max(-0.2, Math.min(0.45, s.pop * 1.6)), fit = Math.min(1, w / 3) * (txt.length > 4 ? 0.82 : 1);
    if (d.k === 'lock') { this.labels.text(txt, cx, 0.72, z + 0.45, 1.0 * bump * fit, 0xffffff); const [rt, rs] = this.gateText(d.r); this.labels.text((rs ? rs + ' ' : '') + rt, cx, 2.95, z, 0.8 * fit, 0x9ff0ff); }
    else { this.labels.text(txt, cx, sub ? 0.95 : 1.28, z, (sub ? 0.95 : 1.4) * bump * fit, 0xffffff); if (sub) this.labels.text(sub, cx, 1.82, z, 0.78 * fit, 0xfff2b0); }
  }

  private drawCrew(sim: Sim, dt: number, x: number, z: number) {
    const n = Math.min(this.maxVis, visible(sim.count)); const moving = (this.mode === 'play' && sim.phase === 'run') || (sim.phase === 'won' && sim.level.end.t === 'wave' && this.cheer < 0.6);
    const sp = moving ? 1 : Math.min(1, Math.abs(sim.vx) * 0.25); this.run += dt * (6 + 11 * sp); this.lean = lerp(this.lean, THREE.MathUtils.clamp(sim.vx * 0.045, -0.42, 0.42), 1 - Math.exp(-dt * 14));
    const ch = this.cheer > 0.25; if (this.cheer > 0) this.cheer += dt; this.crewHi.begin(); this.crewLo.begin(); this.crew = n <= 14 ? this.crewHi : this.crewLo; this.crewSh.begin(); const home = this.mode === 'home';
    const turn = ch ? Math.min(1, (this.cheer - 0.25) * 3) * Math.PI : Math.max(0, 1 - this.introT * 2.6) * -2.62;
    for (let i = 0; i < n; i++) {
      const o = this.members[i], sl = slot(i); const back = (1.5 - sl.z) * 0.33; const k = 1 - Math.exp(-dt * Math.max(12, 48 - back * 26)); o.x += (x + sl.x - o.x) * k;
      o.vs += (1 - o.s) * 210 * dt; o.vs *= Math.exp(-dt * 13); o.s += o.vs * dt; const s = Math.max(0.01, o.s);
      const ph = this.run + o.ph, hop = ch ? Math.abs(Math.sin(this.cheer * 7 + o.ph)) * 0.42 : home ? Math.max(0, Math.sin(this.t * 4.6 + i * 1.3) - 0.35) * 0.13 : Math.abs(Math.sin(ph)) * 0.1 * sp, idle = Math.sin(this.t * 3 + o.ph) * 0.012;
      const zz = -(z + sl.z); this.crew.push(mat(o.x, hop, zz, moving ? -0.09 : 0, -this.lean * 0.9 + turn, -this.lean, s, s * (1 + idle), s), ph, 0, ch ? 0.35 : home ? 0.06 : 0.15 + 0.8 * sp, (i % 5 === 2 || i % 7 === 5 ? 0.25 : 0));
      this.crewSh.push(m4);
      this.decals.push(0, o.x, zz + 0.05, 0.85 * s, 0.75 * s, 0x15183a, 0, 0.42);
    }
    for (let i = n; i < this.members.length; i++) { const o = this.members[i]; o.s = 0; o.vs = 0; o.x = x + slot(i).x; }
    this.falls = this.falls.filter((f) => f.t < 0.85);
    for (const f of this.falls) { f.t += dt; f.vy -= 17 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.r += f.vr * dt; if (f.y < 0.1 && f.vy < 0) { f.y = 0.1; f.vy *= -0.35; f.vr *= 0.5; } const s = f.t > 0.5 ? Math.max(0.01, (0.85 - f.t) / 0.35) : 1; this.crew.push(mat(f.x, f.y, f.z, f.r, f.r * 0.4, f.r * 0.7, s), 0, Math.max(0, 0.5 - f.t * 2), 0.8); }
    this.crewHi.end(); this.crewLo.end(); this.crewSh.end();
    if (this.mode === 'play' && sim.count > 0 && !ch) { this.countPop = Math.max(0, this.countPop - dt * 3.2); const s = (1 + Math.sin(this.countPop * Math.PI) * 0.4) * Math.min(1, Math.max(0, this.introT * 2.6 - 1)); if (s > 0) this.over.text(fmt(sim.count), x, 2.05, -z, 0.92 * s, 0xffffff, 1, 0); }
  }

  private drawWater(sim: Sim, dt: number, x: number, z: number) {
    this.water.begin(); this.sprayT += dt; const on = (sim.phase === 'run' || sim.phase === 'boss') && this.mode === 'play' && this.introT > 0.25; const hyd = sim.hydrant > 0; const w = (0.062 + Math.min(0.05, sim.count * 0.0006)) * (hyd ? 2.0 : 1);
    if (on) for (let i = 0; i < sim.nStreams; i++) {
      const s = sim.streams[i]; if (!s.on) continue; const vis = visible(sim.count), idx = Math.min(Math.floor((i * vis) / sim.nStreams), this.maxVis - 1), mx = this.members[idx]; const len = Math.max(0.6, s.len + 0.1), bend = THREE.MathUtils.clamp(-sim.vx * 0.075, -1.3, 1.3) * Math.min(1, len / 10);
      const free = s.kind === 0; this.water.push(mx.x, 0.62, -(z + s.oz) - 0.62, len, free ? 0.1 : s.kind === 1 ? 0.6 : 0.85, w, bend, free ? 0.55 : 0.2, 0, i * 1.7);
      if (Math.random() < dt * 14 * this.particles.amount) { const f = 0.25 + Math.random() * 0.75; this.particles.emit('drop', 1, mx.x + bend * f * f, 0.95, -(z + s.oz) - 0.6 - len * f, { c: WATER, v: 0.7, up: 1.6, s: 0.055, T: 0.4, vz: -7 }); }
      if (free && Math.random() < dt * 9) this.particles.emit('drop', 2, mx.x + bend, 0.1, -(z + s.oz) - 0.6 - len, { c: WATER, v: 1.5, up: 2.2, s: 0.06, T: 0.3, vz: -4 });
    }
    if (hyd && on) for (const s of [-1, 1]) { this.water.push(s * 3.6, 0.5, -z + 1, 13, 0.4, 0.2, 0, 2.6, -s * 2.4, s); if (Math.random() < dt * 30) this.particles.emit('drop', 2, s * 1.4, 0.4, -z - 12, { c: WATER, v: 3, up: 4, s: 0.1, T: 0.5 }); }
    this.dro.begin();
    if (sim.drone > 0 && this.mode === 'play') { const y = 2.75 + Math.sin(this.t * 4) * 0.12, dz = -z - 1.2, out = sim.drone < 0.6 ? 1 - sim.drone / 0.6 : 0; this.dro.push(mat(sim.droneX, y + out * 6, dz, -0.12, 0, -this.lean, 1.15)); const T = sim.droneTarget; if (T && on) { const l = Math.max(1, T.z - z - 1.2); this.water.push(sim.droneX, y - 0.3, dz - 0.4, l, 0.8, 0.085, 0, 0.2, T.x - sim.droneX, 9); } }
  }

  private drawMobs(sim: Sim, dt: number, al: number) {
    for (const k in this.mobFx) this.mobFx[k as MobKind].begin();
    for (const m of sim.mobs) {
      if (m.dead) continue; const d = m.z - sim.z; // ver weg meteen op ware grootte: ze komen over de horizon
      let sc = this.mobScale.get(m.id) ?? (d > 40 ? 1 : 0); sc += (1 - sc) * Math.min(1, dt * 9); this.mobScale.set(m.id, sc);
      const x = lerp(m.px, m.x, al), z = -lerp(m.pz, m.z, al), ph = m.phase + this.t * 7, hit = m.hit * m.hit; let y = 0, rx = 0, rz = 0, s = sc, sx = 1, sy = 1; const ry = THREE.MathUtils.clamp((sim.x - m.x) * 0.12, -0.5, 0.5);
      if (m.k === 'vlam' || m.k === 'olie') { const h = Math.abs(Math.sin(ph)); y = h * 0.16; sy = 0.92 + h * 0.14; sx = 1.05 - h * 0.08; rz = Math.sin(ph) * 0.08; }
      else if (m.k === 'groot') { const h = Math.abs(Math.sin(ph * 0.5)); y = h * 0.1; rz = Math.sin(ph * 0.5) * 0.07; s *= 0.72 + 0.28 * (m.hp / m.max); sy = 0.96 + h * 0.07; }
      else if (m.k === 'vonk') { y = Math.abs(Math.sin(ph * 1.6)) * 0.35; rz = Math.sin(this.t * 9 + m.phase) * 0.35; s *= 1.1; }
      else if (m.k === 'vogel') { y = Math.sin(ph * 0.6) * 0.15; rz = -Math.cos(m.t * 2.1 + m.phase) * 0.35; s *= 1.15; }
      else if (m.k === 'lasser') { y = 0.25 + Math.sin(ph * 0.5) * 0.12; s *= 1.15; }
      else if (m.k === 'schuif') { rz = Math.cos(m.t * CFG.mobs.schuif.pace + m.phase) * -0.07; y = Math.abs(Math.sin(this.t * 13)) * 0.025; this.decals.push(2, 0, z, 6.4, 1.5, 0xffb02e, 0); }
      else if (m.k === 'sneeuwbal') { y = 1.0; rx = m.t * 3.2; }
      else if (m.k === 'spuwer') { const k = m.awake ? Math.min(1, m.hold / CFG.mobs.spuwer.every) : 0.4, kick = Math.max(0, 1 - k * 5), load = Math.max(0, k * 2 - 1); s *= 1.2; sy = 1 - kick * 0.28 + load * 0.1; sx = 1 + kick * 0.2 - load * 0.05; if (m.awake && kick > 0.8 && m.t > 0.5) this.particles.emit('puff', 1, x, 2, z + 0.4, { c: [0xffe2c0, 0xffffff], v: 1.4, up: 2, s: 0.28, T: 0.45, g: -1 }); }
      else if (m.k === 'vat') { rz = m.hit ? Math.sin(this.t * 70) * 0.05 : 0; }
      if (hit > 0.05 && m.k !== 'vat') { sx *= 1 + hit * 0.12; sy *= 1 - hit * 0.12; }
      this.mobFx[m.k].push(mat(x, y, z, rx, solid(m.k) || m.k === 'vat' ? 0 : ry, rz, s * sx, s * sy, s * sx), m.phase, solid(m.k) ? 0 : hit * 0.8, 0);
      const glow = solid(m.k) || m.k === 'vat' ? 0x15183a : m.k === 'lasser' ? 0x4a9aff : 0xff7a1c; this.decals.push(0, x, z, m.r * 4.2 * s, m.r * 3.6 * s, glow, 0, glow === 0x15183a ? 0.4 : 0.55);
      if (m.k === 'groot') this.labels.text(fmt(m.hp), x, 2.95 * s, z + 0.6, 0.92 * (1 + hit * 0.18), 0xffffff);
      if (!solid(m.k) && m.k !== 'vat' && Math.random() < dt * (m.k === 'groot' ? 5 : 1.3)) this.particles.emit('spark', 1, x, 0.9 * s, z, { c: m.k === 'lasser' ? [0x8ae0ff, 0x4a7aff] : FIRE, v: 0.6, up: 2.2, s: 0.06, T: 0.8, g: -1.5, spread: m.r });
    }
  }

  private drawBoss(sim: Sim, dt: number) {
    for (const [k, f] of this.bossFx) if (k !== this.bossKey) { f.begin(); f.end(); }
    const f = this.boss; if (!f || !this.bossKey) return; f.begin();
    const big = sim.level.end.t === 'boss', z = sim.boss ? sim.boss.z : sim.level.length + CFG.boss.distance; const d = z - sim.z;
    if (d < CFG.view + 4 && this.bossDie < 1.15) {
      const hit = sim.boss ? sim.boss.hit : 0; if (this.bossIn > 0) this.bossIn = Math.min(1, this.bossIn + dt * 1.1); this.bossWind = Math.max(0, this.bossWind - dt * 1.7);
      const w = Math.sin(this.bossWind * Math.PI), roar = this.bossIn > 0 && this.bossIn < 1 ? Math.sin(this.bossIn * Math.PI) : 0; const bx = sim.boss ? sim.boss.x : 0, kind = big ? 0 : sim.level.end.kind ?? 1; let s = 1 + roar * 0.16, y = 0, x = bx, rz = Math.sin(this.t * 1.7) * 0.03; const vx = sim.boss && sim.level.end.sway ? Math.cos(Math.max(0, sim.boss.t - CFG.boss.intro) * 0.95) * sim.level.end.sway : 0; const rage = sim.boss && sim.boss.t > CFG.boss.enrageAfter ? 0.35 : 0;
      let sy = 1 + Math.sin(this.t * 3.4) * 0.022 - hit * 0.022 + w * 0.07;
      // elk figuur beweegt op zijn eigen manier
      if (kind === 2) { rz = -vx * 0.12 + Math.sin(this.t * 9) * 0.02; } else if (kind === 3) { const h = Math.abs(Math.sin(this.t * 4.2)); y = h * 0.75; sy *= 0.9 + h * 0.16; rz = -vx * 0.09; } else if (kind === 4) { y = Math.abs(Math.sin(this.t * 6)) * 0.14; rz = Math.sin(this.t * 6) * 0.07; } else if (kind === 5) { rz = Math.sin(this.t * 1.5) * 0.11; } else if (kind === 6) { y = 0.75 + Math.sin(this.t * 3.6) * 0.32; rz = -vx * 0.16; }
      if (this.bossDie >= 0) { this.bossDie += dt * 0.85; const k = Math.min(1, this.bossDie); x = bx + Math.sin(this.t * 55) * 0.12 * (1 - k); s = 1 - k * k; sy = 1 - k * 0.4; rz = k * 0.3; if (Math.random() < dt * 26) this.particles.emit('puff', 2, bx, 2, -z, { v: 3, up: 3, s: 0.9, T: 1.2, g: -1.2, spread: 1.8 }); }
      s = Math.max(0.01, s); f.push(mat(x, y, -z, -0.02 + w * 0.12, vx * 0.12, rz, s * (1 + hit * 0.012), s * sy, s), 1, this.bossDie >= 0 ? 0.6 : hit * 0.3, 0, roar * 1.2 + w * 0.8 + rage);
      this.decals.push(0, bx, -z + 0.4, (big ? 13 : 8.5) * s, 8 * s, big && sim.level.world === 5 ? 0x5a7aff : 0xff6a1c, 0, 0.6);
      if (this.bossDie < 0 && Math.random() < dt * 22) this.particles.emit('spark', 1, bx + (Math.random() - 0.5) * 5, 3 + Math.random() * 3, -z, { c: FIRE, v: 1, up: 3.5, s: 0.1, T: 1.2, g: -2 });
    }
    f.end();
  }
  private drawZones(sim: Sim) {
    this.balls.begin(); this.rollers.begin(); this.marks.begin();
    for (const q of sim.zones) {
      const k = q.t / q.T; const z0 = -sim.z;
      if (q.k === 'ball') { this.marks.push(1, q.x, -q.z, q.r * 2.35, q.r * 2.35, 0xff2a1a, k); const f = sim.boss ? Math.max(0, (k - 0.25) / 0.75) : k; if (k > 0.25 || !sim.boss) { const y = lerp(sim.boss ? 4.2 : 1.9, 0.4, f) + Math.sin(f * Math.PI) * 3.2, x = lerp(q.sx, q.x, f), z = -lerp(q.sz, q.z, f); this.balls.push(mat(x, y, z, this.t * 8, 0, 0, 1.25), 0, 0, 0); if (Math.random() < 0.6) this.particles.emit('spark', 1, x, y, z, { c: FIRE, v: 0.6, up: 0.6, s: 0.14, T: 0.4, g: 1 }); } }
      else { const w = q.k === 'half' ? 3.3 : q.r * 2.1; this.marks.push(2, q.x, z0 - 3.2, w, 15, 0xff2a1a, k); const f = Math.max(0, (k - 0.3) / 0.7); if (k > 0.3) { const z = -lerp(q.sz, sim.z, f); const n = q.k === 'half' ? 2 : 1; for (let i = 0; i < n; i++) { const x = q.x + (i - (n - 1) / 2) * 1.6; const snow = sim.level.world === 3; if (snow) this.snowRollers.push(mat(x, 0.95, z, this.t * 9, 0, 0, n > 1 ? 0.8 : 0.95)); else this.rollers.push(mat(x, 0.7, z, this.t * 9, 0, 0, n > 1 ? 0.85 : 1, 1.05, 1.05)); } if (Math.random() < 0.5) this.particles.emit('puff', 1, q.x, 0.2, z, { c: 0xffd9b8, v: 1, up: 1, s: 0.25, T: 0.4, spread: q.r }); } }
    }
    this.balls.end(); this.rollers.end(); this.marks.end();
  }
  private ambient(dt: number, z: number) {
    const W = this.lucht.weer; const e = (k: 'puff' | 'spark' | 'bit' | 'drop', rate: number, o: Parameters<Particles['emit']>[5], y: number, wide = 14) => { const n = rate * dt * this.particles.amount; for (let i = Math.floor(n + Math.random()); i > 0; i--) this.particles.emit(k, 1, (Math.random() - 0.5) * wide, y, -z - 2 - Math.random() * 22, o); };
    if (W === 'sneeuw') e('spark', 30, { c: 0xffffff, v: 0.8, up: -1.7, s: 0.06, T: 3.2, g: 0, drag: 0 }, 6.5);
    else if (W === 'storm') e('spark', 62, { c: 0xffffff, v: 1.2, up: -2.6, s: 0.075, T: 1.9, g: 0, drag: 0, vx: 5.5 }, 5.5, 22);
    else if (W === 'regen') { e('drop', 70, { c: 0xcfe8ff, v: 0.1, up: -15, s: 0.028, T: 0.55, g: 0, drag: 0 }, 8); e('drop', 26, { c: 0xe6f6ff, v: 1.2, up: 1.2, s: 0.03, T: 0.22, g: 9 }, 0.08, 7); }
    else if (W === 'vonken') e('spark', 18, { c: FIRE, v: 1, up: 1.4, s: 0.055, T: 2.6, g: -0.3, drag: 0 }, 0.5);
    else if (W === 'blad') e('bit', 6, { c: this.world === 3 ? [0x8ac84a, 0xd8e05a] : [0xff9a5a, 0xffc24a, 0xe05a6a], v: 1, up: -0.9, s: 0.13, T: 3.4, g: 0, drag: 0, vx: 1.2 }, 4.6);
    else if (W === 'vuurvlieg') e('spark', 9, { c: this.world === 4 ? [0x5ff0e0, 0xffb84a] : [0xffe88a, 0xfff6c8], v: 0.6, up: 0.8, s: 0.05, T: 2.6, g: 0, drag: 0 }, 0.8);
    else e('spark', 5, { c: 0xffd9a0, v: 0.6, up: 0.6, s: 0.04, T: 3, g: 0, drag: 0 }, 1.5);
  }

  render(sim: Sim, al: number, dt: number, real: number) {
    this.t += dt; U.time.value = this.t % 1000; const x = lerp(sim.px, sim.x, al), z = lerp(sim.pz, sim.z, al);
    // strook i ligt op (basis + i); de derde strook ligt aan het begin achter de start
    const base = Math.floor(Math.max(0, z - 12) / STRIP), far = CFG.view + 6; this.strips.forEach((s, n) => { const i = Math.floor(n / CHUNKS), o = (base + i - (base === 0 && i === 2 ? 3 : 0)) * STRIP, c = o + (n % CHUNKS) * CHUNK; s.position.z = -o; s.visible = c < z + far && c + CHUNK > z - 12; if (s.visible) s.geometry = (c > z + 34 ? this.far : this.stripGeo)[this.world]![n % CHUNKS]; });
    // herkenningspunten langs de route
    const B = 118, b0 = Math.floor((z + 4) / B); this.bogen.forEach((b, i) => { const at = (b0 + ((b0 + i) % 2)) * B + 66; b.position.z = -at; b.visible = at < z + far && at > z - 6 && (!this.bossKey || at < sim.level.length - 4); });
    this.labels.begin(); this.over.begin(); this.decals.begin();
    this.drawGates(sim, dt); this.drawMobs(sim, dt, al); this.drawBoss(sim, dt); this.drawZones(sim); for (const k in this.mobFx) this.mobFx[k as MobKind].end();
    this.drawCrew(sim, dt, x, z); this.drawWater(sim, dt, x, z);
    this.hyd.begin(); this.munt.begin(); for (const f of this.folk) f.begin();
    for (const it of sim.items) {
      if (it.k === 'munt') { this.munt.push(mat(it.x, 0.62 + Math.sin(this.t * 5 + it.z) * 0.08, -it.z, 0, this.t * 4 + it.z * 0.35, 0, 1.75)); this.decals.push(0, it.x, -it.z, 0.8, 0.6, 0x15183a, 0, 0.35); continue; }
      if (it.k === 'bewoner') { const j = Math.abs(Math.sin(this.t * 6 + it.id)), k = Math.round(it.z) % 3; this.folk[k].push(mat(it.x, j * 0.24, -it.z, 0, clampA(sim.x - it.x) * 0.2, 0, 1.12, 1.12 * (0.95 + j * 0.08), 1.12), it.id); this.decals.push(1, it.x, -it.z, 1.7, 1.7, 0x5fe08a, 0); continue; }
      const b = Math.sin(this.t * 4 + it.id) * 0.12; if (it.k === 'kraan') this.hyd.push(mat(it.x, 0.1 + Math.abs(b), -it.z, 0, this.t * 1.4, 0, 1.15)); else this.dro.push(mat(it.x, 1.1 + b, -it.z, 0, this.t * 1.4, 0, 1.2)); this.decals.push(1, it.x, -it.z, 2.3, 2.3, 0xffd23a, 0.3);
    }
    // geredde bewoners springen de ploeg in
    if (this.saved.length) { this.saved = this.saved.filter((o) => (o.t += dt * 2.6) < 1); for (const o of this.saved) { const k = o.t; this.folk[o.k].push(mat(lerp(o.x, x, k), Math.sin(k * Math.PI) * 1.9 + 0.2, -lerp(o.z, z + 0.4, Math.min(1, k * 1.6)), 0, k * 7, 0, 1.12 * (1 - k * 0.55)), 0); } }
    this.munt.end(); for (const f of this.folk) f.end();
    this.hyd.end(); this.dro.end(); this.water.end(); this.decals.end(); this.ambient(dt, z); this.particles.update(dt);
    this.pops = this.pops.filter((p) => (p.t += dt) < p.T); for (const p of this.pops) { const k = p.t / p.T, s = p.size * (k < 0.18 ? 0.4 + (k / 0.18) * 0.85 : k < 0.3 ? 1.25 - ((k - 0.18) / 0.12) * 0.25 : 1); this.over.text(p.s, p.x, p.y + k * 1.5, p.z - (this.mode === 'play' && sim.phase === 'run' ? p.t * CFG.crew.speed * 0.9 : 0), s, p.c, k > 0.7 ? (1 - k) / 0.3 : 1); }
    this.labels.end(); this.over.end();
    this.camera(sim, x, z, real);
    const W = this.lucht; this.sun.position.set(W.sunPos[0], W.sunPos[1], -z + W.sunPos[2]); this.sun.target.position.set(0, 0, -z - 4);
    this.renderer.render(this.scene, this.cam);
  }
  private camera(sim: Sim, x: number, z: number, dt: number) {
    this.camX = lerp(this.camX, x * 0.32, 1 - Math.exp(-dt * 7)); const boss = sim.boss ? 1 : 0; this.camBlend = lerp(this.camBlend, boss, 1 - Math.exp(-dt * 2.4));
    let px = 0, py = 0, pz = 0, lx = 0, ly = 0, lz = 0, k = 1 - Math.exp(-dt * 16); const b = this.camBlend; const tall = Math.min(1.1, Math.max(0.94, 0.47 / this.cam.aspect));
    if (this.cheer > 0.5 && sim.level.end.t === 'wave') { px = this.camX; py = 6; pz = -z + 7.5; lx = this.camX; ly = 0.4; lz = -z - 2; k = 1 - Math.exp(-dt * 3); }
    else { px = this.camX; py = lerp(9.6, 9.2, b) * tall; pz = -z + lerp(9.3, 9.9, b) * tall; lx = this.camX * 0.85; ly = lerp(0, 1.4, b); lz = -z - lerp(6.6, 7.4, b); }
    // startscherm: dichtbij, schuin achter de ploeg; bij het begin zwaait de camera vloeiend naar de speelstand
    if (this.mode === 'play') this.introT = Math.min(1, this.introT + dt / CFG.feel.intro); this.intro = this.introT * this.introT * (3 - 2 * this.introT);
    if (this.intro < 1) {
      const i = this.intro, a = this.t * 0.35, wide = this.cam.aspect > 0.7 ? 0.25 : 0; const far = 1 + Math.min(1.1, (visible(sim.count) - 1) * 0.045) + wide;
      px = lerp(x + (1.75 + Math.sin(a) * 0.22) * far, px, i); py = lerp((1.75 + Math.sin(a * 1.3) * 0.08) * far, py, i); pz = lerp(-z + 4.0 * far, pz, i);
      lx = lerp(x - 0.42, lx, i); ly = lerp(this.cam.aspect > 0.7 ? 0.35 : 0.62, ly, i); lz = lerp(-z - 1.2, lz, i); k = this.introT > 0 ? 1 - Math.exp(-dt * 24) : k;
    }
    if (this.snap) { k = 1; this.snap = false; }
    // z volgt de ploeg direct; de rest wordt gladgestreken
    const rz = pz + z; this.camPos.x = lerp(this.camPos.x, px, k); this.camPos.y = lerp(this.camPos.y, py, k); this.camPos.z = lerp(this.camPos.z, rz, k); this.camLook.x = lerp(this.camLook.x, lx, k); this.camLook.y = lerp(this.camLook.y, ly, k); this.camLook.z = lerp(this.camLook.z, lz + z, k);
    this.shake = Math.max(0, this.shake - dt * 2.3); const s = this.shake * this.shake * 0.42, T = this.t * 47;
    this.cam.position.set(this.camPos.x + Math.sin(T) * s, this.camPos.y + Math.sin(T * 1.3 + 1) * s, -z + this.camPos.z); this.cam.lookAt(this.camLook.x, this.camLook.y, -z + this.camLook.z); this.cam.rotateZ(Math.sin(T * 0.9) * s * 0.05);
  }
  /** Schermbreedte in wereldeenheden ter hoogte van de ploeg, voor het sturen. */
  worldWidth() { return 2 * Math.tan((this.cam.fov * Math.PI) / 360) * this.cam.aspect * 13.4; }
}
export type { Zone };
