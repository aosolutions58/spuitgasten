/** Spellogica met vaste tijdstap. Weet niets van tekenen, geluid of invoer. */
import { CFG } from '../config';
import { Rng } from './rng';
import type { Boss, Gate, GateDef, Item, LevelDef, Mob, MobKind, RunStats, SimEvent, Zone } from './types';

const GA = 2.399963;
/** Dingen die je niet kunt blussen, alleen ontwijken. */
export const solid = (k: MobKind) => k === 'sneeuwbal' || k === 'blok' || k === 'schuif';
export const slideX = (t: number, phase: number) => Math.sin(t * CFG.mobs.schuif.pace + phase) * CFG.mobs.schuif.reach;
const SLOTS: { x: number; z: number }[] = [];
for (let i = 0; i < 64; i++) {
  const r = CFG.crew.slot * Math.sqrt(i) * 1.12;
  SLOTS.push({ x: Math.cos(i * GA) * r * 0.92, z: Math.sin(i * GA) * r * 1.12 });
}
export const slot = (i: number) => SLOTS[i];
export const crewRadius = (n: number) => 0.28 + CFG.crew.slot * Math.sqrt(Math.max(0, Math.min(n, CFG.crew.maxVisible) - 1)) * 1.03;
export const visible = (n: number) => Math.min(CFG.crew.maxVisible, Math.max(0, Math.ceil(n)));

export function gateGood(g: GateDef): boolean { return g.k === 'add' ? g.v >= 0 : true; }
export function applyGate(g: GateDef, n: number): number {
  if (g.k === 'add') return n + g.v;
  if (g.k === 'mul') return n * g.v;
  return n;
}

export interface Stream { on: boolean; ox: number; oz: number; len: number; kind: 0 | 1 | 2; tick: number }

export class Sim {
  x = 0; z = 0; px = 0; pz = 0; targetX = 0; vx = 0;
  count: number; peak: number;
  power: number; rate: number;
  time = 0;
  phase: 'run' | 'boss' | 'won' | 'lost' = 'run';
  gates: Gate[] = []; mobs: Mob[] = []; items: Item[] = []; zones: Zone[] = [];
  boss: Boss | null = null;
  streams: Stream[] = [];
  nStreams = 0;
  hydrant = 0; drone = 0; droneX = 0; droneZ = 0; droneTarget: { x: number; z: number } | null = null;
  coins = 0; // onderweg gepakt
  events: SimEvent[] = [];
  private queue: LevelDef['events'];
  private qi = 0;
  private nid = 1;
  private rng: Rng;

  constructor(public level: LevelDef, stats: RunStats, seed = 1) {
    this.count = this.peak = stats.crew;
    this.power = CFG.water.power * stats.power;
    this.rate = CFG.water.rate * stats.rate;
    this.rng = new Rng(seed * 977 + level.id);
    this.queue = [...level.events].sort((a, b) => a.z - b.z);
    for (let i = 0; i < CFG.water.maxStreams; i++) this.streams.push({ on: false, ox: 0, oz: 0, len: 0, kind: 0, tick: ((i * 0.618) % 1) });
  }

  get maxX() { return Math.max(0.55, CFG.road.half - crewRadius(this.count) * 0.82); }
  get progress() { return Math.min(1, this.z / this.level.length); }
  get dps() { return this.count * this.power * this.rate * (this.hydrant > 0 ? CFG.items.hydrantMul : 1); }

  /** Zet de sterkte van de ploeg (startscherm: upgrades werken meteen door). */
  setStats(s: RunStats) { this.count = this.peak = s.crew; this.power = CFG.water.power * s.power; this.rate = CFG.water.rate * s.rate; }
  /** Zet klaar wat al in beeld is, zonder dat het spel begint. */
  prepare() { this.spawn(); }

  steer(x: number) { this.targetX = Math.max(-CFG.road.half, Math.min(CFG.road.half, x)); }

  step() {
    const dt = CFG.step;
    this.px = this.x; this.pz = this.z;
    for (const m of this.mobs) { m.px = m.x; m.pz = m.z; }
    if (this.phase === 'lost') return;
    this.time += dt;
    const tx = Math.max(-this.maxX, Math.min(this.maxX, this.targetX));
    this.x += (tx - this.x) * (1 - Math.exp(-CFG.crew.steer * dt));
    this.vx = (this.x - this.px) / dt;
    if (this.phase === 'won') { if (this.level.end.t === 'wave') this.z += CFG.crew.speed * 0.5 * dt; return; }
    if (this.phase === 'run') { const left = this.level.length - this.z; this.z += CFG.crew.speed * (this.level.end.t === 'wave' ? 1 : Math.max(0.2, Math.min(1, left / CFG.crew.brake))) * dt; }
    this.hydrant = Math.max(0, this.hydrant - dt);
    this.drone = Math.max(0, this.drone - dt);
    this.spawn();
    this.moveGates(dt);
    this.moveMobs(dt);
    if (this.phase === 'run' || this.phase === 'boss') this.spray(dt);
    this.doItems();
    this.doZones(dt);
    if (this.phase === 'run' && this.z >= this.level.length) {
      if (this.level.end.t === 'wave') this.win();
      else {
        this.phase = 'boss';
        const e = this.level.end;
        this.boss = { hp: e.hp, max: e.hp, z: this.level.length + CFG.boss.distance, x: 0, t: 0, next: CFG.boss.intro + 0.5, interval: e.interval, atkI: 0, hit: 0, dead: false, deadT: 0 };
        this.events.push({ e: 'bossin' });
      }
    }
    if (this.boss && this.phase === 'boss') this.doBoss(dt);
  }

  private spawn() {
    while (this.qi < this.queue.length && this.queue[this.qi].z < this.z + CFG.view) {
      const q = this.queue[this.qi++];
      if (q.t === 'gates') this.gates.push({ id: this.nid++, z: q.z, l: clone(q.l), r: clone(q.r), move: q.move ?? 0, swap: q.swap ?? 0, div: 0, acc: [0, 0], hit: [0, 0], done: false, flip: false, near: false });
      else if (q.t === 'mob') this.addMob(q.k, q.x, q.z, q.hp, q.dmg);
      else this.items.push({ id: this.nid++, k: q.k, v: q.v ?? 0, x: q.x, z: q.z, done: false });
    }
    // alleen opruimen als er iets weg moet: scheelt geheugenrommel en dus haperingen
    if (this.gates.some((g) => g.z <= this.z - 9)) this.gates = this.gates.filter((g) => g.z > this.z - 9);
    if (this.mobs.some((m) => m.dead || m.z <= this.z - 7)) this.mobs = this.mobs.filter((m) => !m.dead && m.z > this.z - 7);
    if (this.items.some((m) => m.done || m.z <= this.z - 7)) this.items = this.items.filter((m) => !m.done && m.z > this.z - 7);
  }

  private addMob(k: MobKind, x: number, z: number, hp: number, dmg: number) {
    const m: Mob = { id: this.nid++, k, x, z, px: x, pz: z, hp, max: hp, dmg, r: CFG.mobs[k].r, hit: 0, phase: this.rng.range(0, 6.28), awake: false, t: 0, dead: false, hold: 0, born: this.time };
    if (k === 'schuif') m.x = m.px = slideX(0, m.phase);
    this.mobs.push(m);
    return m;
  }

  private moveGates(dt: number) {
    for (const g of this.gates) {
      g.hit[0] = Math.max(0, g.hit[0] - dt * 6); g.hit[1] = Math.max(0, g.hit[1] - dt * 6);
      if (g.done) continue;
      if (g.move) g.div = Math.sin(this.time * 1.5 + g.id) * g.move;
      if (g.swap) {
        const f = Math.floor(this.time / g.swap) % 2 === 1;
        if (f !== g.flip) { g.flip = f; const a = g.l; g.l = g.r; g.r = a; const h = g.acc[0]; g.acc[0] = g.acc[1]; g.acc[1] = h; }
      }
      if (this.z >= g.z - 0.1) {
        g.done = true;
        const side: 0 | 1 = this.x < g.div ? 0 : 1;
        this.pass(g, side);
      }
    }
  }

  private pass(g: Gate, side: 0 | 1) {
    const d = side ? g.r : g.l;
    const gx = side ? (g.div + CFG.road.half) / 2 : (g.div - CFG.road.half) / 2;
    if (d.k === 'lock') {
      this.events.push({ e: 'lockfail', id: g.id, side, x: gx, z: g.z });
      this.lose(Math.max(this.count > 1 ? 1 : 0, Math.round(this.count * CFG.gates.lockPenalty)), this.x, g.z);
      return;
    }
    const from = this.count;
    if (d.k === 'rate') this.rate *= 1 + d.v;
    else if (d.k === 'power') this.power *= 1 + d.v;
    else this.count = Math.min(CFG.crew.maxCount, Math.max(0, Math.round(applyGate(d, this.count))));
    this.peak = Math.max(this.peak, this.count);
    this.events.push({ e: 'gate', id: g.id, side, good: gateGood(d), g: d, x: gx, z: g.z, from, to: this.count });
    if (this.count < from) this.events.push({ e: 'lost', n: from - this.count, x: this.x, z: g.z, slots: slotList(from, from - this.count) });
    if (this.count <= 0) this.gameOver();
  }

  private lose(n: number, x: number, z: number, near?: (sx: number, sz: number) => boolean) {
    n = Math.min(this.count, Math.round(n));
    if (n <= 0) return 0;
    const from = this.count;
    this.count -= n;
    const slots: number[] = [];
    if (near) for (let i = 0; i < visible(from) && slots.length < 14; i++) if (near(this.x + SLOTS[i].x, this.z + SLOTS[i].z)) slots.push(i);
    this.events.push({ e: 'lost', n, x, z, slots: slots.length ? slots.slice(0, Math.max(1, n)) : slotList(from, n) });
    if (this.count <= 0) this.gameOver();
    return n;
  }

  /** Doorgaan na verlies: een halve ploeg terug en de weg vlak voor je vrij. */
  revive(share: number) {
    this.count = Math.max(5, Math.round(this.peak * share)); this.zones = []; for (const m of this.mobs) if (m.z < this.z + 14) m.dead = true;
    if (this.boss) { this.phase = 'boss'; this.boss.t = Math.min(this.boss.t, CFG.boss.enrageAfter - 6); this.boss.next = this.boss.t + 2; } else this.phase = 'run';
    this.vx = 0; this.targetX = this.x;
  }
  private gameOver() { if (this.phase === 'lost') return; this.count = 0; this.phase = 'lost'; this.events.push({ e: 'lose' }); }
  private win() { this.phase = 'won'; this.zones = []; this.events.push({ e: 'win' }); }

  /** Deel van de zichtbare ploeg binnen een gebied. */
  private frac(test: (x: number, z: number) => boolean) {
    const n = visible(this.count); let c = 0;
    for (let i = 0; i < n; i++) if (test(this.x + SLOTS[i].x, this.z + SLOTS[i].z)) c++;
    return n ? c / n : 0;
  }

  private moveMobs(dt: number) {
    const R = crewRadius(this.count);
    for (const m of this.mobs) {
      if (m.dead) continue;
      m.hit = Math.max(0, m.hit - dt * 7);
      const d = m.z - this.z;
      if (!m.awake) { if (d < (m.k === 'spuwer' ? CFG.mobs.spuwer.from : CFG.mobs.wake) || m.k === 'schuif') m.awake = true; else continue; }
      m.t += dt;
      const c = CFG.mobs[m.k];
      if (m.k === 'vat' || m.k === 'blok') { /* staat stil */ }
      else if (m.k === 'spuwer') {
        const K = CFG.mobs.spuwer; m.hold += dt;
        if (m.hold >= K.every && d > K.until && this.phase === 'run') { if (this.shoot(m, this.x + this.rng.range(-0.5, 0.5), 1.05, K.hit)) m.hold = 0; }
      }
      else if (m.k === 'schuif') m.x = slideX(m.t, m.phase);
      else if (m.k === 'sneeuwbal') m.z -= CFG.mobs.sneeuwbal.speed * dt;
      else if (m.k === 'vogel') { m.z -= CFG.mobs.vogel.speed * dt; m.x = Math.sin(m.t * 2.1 + m.phase) * 2.5; }
      else if (m.k === 'lasser') {
        const L = CFG.mobs.lasser;
        if (d < L.hover && m.hold < L.stay && this.phase === 'run') {
          m.hold += dt; m.z = this.z + L.hover;
          m.x += Math.sign(Math.sin(m.t * 0.9 + m.phase)) * 1.1 * dt; m.x = clamp(m.x, -2.5, 2.5);
          if (Math.floor(m.hold / L.every) !== Math.floor((m.hold - dt) / L.every)) this.shoot(m, this.x + this.rng.range(-0.5, 0.5), 1.0, CFG.boss.ballHit * 0.6);
        } else m.z -= 2.4 * dt;
      } else {
        const s = (c as { speed: number; chase: number });
        m.z -= s.speed * dt;
        const dx = this.x - m.x;
        m.x += Math.sign(dx) * Math.min(Math.abs(dx), s.chase * dt);
        if (m.k === 'vonk') m.x = clamp(m.x + Math.cos(m.t * 7 + m.phase) * 3.4 * dt, -3, 3);
      }
      // duw monsters uit elkaar
      if (m.k === 'vlam' || m.k === 'olie') for (const o of this.mobs) {
        if (o === m || o.dead || (o.k !== 'vlam' && o.k !== 'olie' && o.k !== 'groot')) continue;
        const ox = m.x - o.x, oz = m.z - o.z, rr = (m.r + o.r) * 0.95;
        if (Math.abs(ox) < rr && Math.abs(oz) < rr) { const q = Math.hypot(ox, oz) || 0.01; if (q < rr) m.x = clamp(m.x + (ox / q) * (rr - q) * 0.3, -3, 3); }
      }
      // contact met de ploeg
      const dz = m.z - this.z;
      if (dz < R + m.r && dz > -R - m.r) {
        const dx = m.x - this.x;
        if (solid(m.k)) {
          if (m.hold === 0) {
            const f = this.frac((x, z) => Math.abs(x - m.x) < m.r && Math.abs(z - m.z) < m.r * 1.6);
            if (f > 0 && dz < R * 0.6) { m.hold = 1; const n = this.lose(Math.max(1, this.count * f * (c as { hit: number }).hit), m.x, m.z, (x) => Math.abs(x - m.x) < m.r); this.events.push({ e: 'contact', x: m.x, z: m.z, k: m.k, n }); }
          }
        } else if (Math.abs(dx) < R * 0.9 + m.r * 0.7 && Math.hypot(dx, dz) < R * 0.95 + m.r * 0.8) {
          m.dead = true;
          if (m.k === 'vat') { this.explode(m, true); continue; }
          const f = m.k === 'groot' ? 0.35 + 0.65 * (m.hp / m.max) : 1;
          const n = this.lose(Math.max(1, m.dmg * f), m.x, m.z);
          this.events.push({ e: 'contact', x: m.x, z: m.z, k: m.k, n });
        }
      }
    }
  }

  private explode(m: Mob, touched: boolean) {
    const b = CFG.mobs.vat.blast;
    this.events.push({ e: 'blast', x: m.x, z: m.z, r: b });
    if (touched) this.lose(Math.max(1, this.count * CFG.mobs.vat.selfHit), m.x, m.z);
    for (const o of [...this.mobs]) if (!o.dead && o !== m && !solid(o.k) && Math.hypot(o.x - m.x, o.z - m.z) < b + o.r) {
      if (o.k === 'vat') { o.dead = true; this.explode(o, false); } else this.damageMob(o, m.dmg);
    }
  }

  private damageMob(m: Mob, d: number) {
    m.hp -= d;
    if (m.hit < 0.4) this.events.push({ e: 'mobhit', id: m.id, x: m.x, z: m.z, k: m.k });
    m.hit = 1;
    if (m.hp <= 0 && !m.dead) {
      m.dead = true;
      this.events.push({ e: 'mobdead', id: m.id, x: m.x, z: m.z, k: m.k, r: m.r });
      if (m.k === 'vat') this.explode(m, false);
      if (m.k === 'olie') for (const s of [-1, 1]) { const c = this.addMob('vlam', clamp(m.x + s * 0.6, -3, 3), m.z + 0.3, Math.max(1, Math.round(m.max * 0.22)), Math.max(1, Math.round(m.dmg * 0.4))); c.awake = true; }
    }
  }

  private hitRes: { d: number; m?: Mob; g?: Gate; side?: 0 | 1; boss?: boolean } = { d: 0 };
  private target(x: number, z0: number) {
    let best = CFG.water.range; const res = this.hitRes; res.d = best; res.m = res.g = res.side = res.boss = undefined;
    for (const m of this.mobs) {
      if (m.dead || solid(m.k)) continue;
      const d = m.z - z0 - m.r * 0.6;
      if (d > -0.4 && d < best && Math.abs(m.x - x) < m.r + CFG.water.aim) { best = Math.max(0.4, d); res.d = best; res.m = m; }
    }
    for (const g of this.gates) {
      if (g.done) continue;
      const d = g.z - z0;
      if (d > 0 && d < best) { best = d; res.d = d; res.m = undefined; res.g = g; res.side = x < g.div ? 0 : 1; }
    }
    if (this.boss && !this.boss.dead) {
      const d = this.boss.z - 1.4 - z0;
      // een baas die heen en weer beweegt moet je volgen
      if (d < best && Math.abs(x - this.boss.x) < (this.level.end.t === 'boss' ? 9 : CFG.boss.width)) { best = d; res.d = d; res.m = undefined; res.g = undefined; res.boss = true; }
    }
    return res;
  }

  private spray(dt: number) {
    const vis = visible(this.count), S = Math.min(vis, CFG.water.maxStreams);
    this.nStreams = S;
    const hyd = this.hydrant > 0 ? CFG.items.hydrantMul : 1;
    const dmg = (this.count / S) * this.power * hyd;
    const gain = (CFG.water.gateGain * Math.sqrt(this.count) / S) * Math.sqrt(this.power) * hyd;
    for (let i = 0; i < this.streams.length; i++) {
      const s = this.streams[i];
      s.on = i < S;
      if (!s.on) continue;
      const sl = SLOTS[Math.floor((i * vis) / S)];
      s.ox = sl.x; s.oz = sl.z;
      const x = this.x + sl.x, z0 = this.z + sl.z + 0.3;
      const t = this.target(x, z0);
      s.len = t.d; s.kind = t.g ? 1 : t.m || t.boss ? 2 : 0;
      s.tick += this.rate * dt;
      while (s.tick >= 1) {
        s.tick -= 1;
        if (t.m && !t.m.dead) this.damageMob(t.m, dmg);
        else if (t.g) this.hitGate(t.g, t.side!, gain, dmg, x);
        else if (t.boss) this.hitBoss(dmg, x);
      }
    }
    if (this.drone > 0) {
      let bm: Mob | null = null, bd = CFG.water.range + 3;
      for (const m of this.mobs) { const d = m.z - this.z; if (!m.dead && !solid(m.k) && d > 1 && d < bd) { bd = d; bm = m; } }
      this.droneX += ((bm ? bm.x * 0.6 : this.x) - this.droneX) * dt * 3; this.droneZ = this.z + 1.5;
      const dd = this.dps * CFG.items.droneShare * dt;
      if (bm) { this.droneTarget = bm; this.damageMob(bm, dd); }
      else if (this.boss && !this.boss.dead) { this.droneTarget = { x: this.boss.x, z: this.boss.z - 1.4 }; this.hitBoss(dd, this.boss.x); }
      else this.droneTarget = null;
    } else this.droneTarget = null;
  }

  private hitGate(g: Gate, side: 0 | 1, gain: number, dmg: number, x: number) {
    const d = side ? g.r : g.l;
    if (g.hit[side] < 0.5) this.events.push({ e: 'gatehit', id: g.id, side, x, z: g.z });
    if (d.k === 'add') {
      g.acc[side] += gain;
      const k = Math.floor(g.acc[side]);
      if (k > 0) { d.v += k; g.acc[side] -= k; g.hit[side] = 1; }
      else g.hit[side] = Math.max(g.hit[side], 0.6);
    } else if (d.k === 'lock') {
      d.v -= dmg; g.hit[side] = 1;
      if (d.v <= 0) {
        if (side) g.r = d.r; else g.l = d.r;
        g.acc[side] = 0;
        this.events.push({ e: 'unlock', id: g.id, side, x: side ? (g.div + CFG.road.half) / 2 : (g.div - CFG.road.half) / 2, z: g.z });
      }
    } else g.hit[side] = Math.max(g.hit[side], 0.4);
  }

  private doItems() {
    const R = crewRadius(this.count);
    for (const it of this.items) {
      if (it.done || Math.abs(it.z - this.z) > 0.8 || Math.abs(it.x - this.x) > (it.k === 'bewoner' ? R * 0.7 + 0.5 : it.k === 'munt' ? R * 0.8 + 0.35 : R + 0.75)) continue;
      it.done = true;
      if (it.k === 'munt') this.coins++;
      else if (it.k === 'bewoner') { this.count = Math.min(CFG.crew.maxCount, this.count + it.v); this.peak = Math.max(this.peak, this.count); }
      else if (it.k === 'kraan') this.hydrant = CFG.items.hydrantTime; else { this.drone = CFG.items.droneTime; this.droneX = this.x; }
      this.events.push({ e: 'item', k: it.k, v: it.v, x: it.x, z: it.z });
    }
  }

  private addZone(k: Zone['k'], x: number, z: number, r: number, T: number, sx: number, sz: number, hit: number) {
    const zn: Zone = { id: this.nid++, k, x, z, r, t: 0, T, sx, sz, hit };
    this.zones.push(zn); this.events.push({ e: 'warn', z: zn });
  }

  /** Schieten onderweg, maar eerlijk: nooit vlak voor of op een poort, want dan kun je niet kiezen én ontwijken. */
  private shoot(m: Mob, x: number, r: number, hit: number) {
    const z = this.z + CFG.crew.speed * CFG.boss.warn; if (this.gates.some((g) => !g.done && g.z > z - 9 && g.z < z + 13)) return false;
    this.addZone('ball', clamp(x, -2.8, 2.8), z, r, CFG.boss.warn, m.x, m.z, hit); return true;
  }

  private doZones(dt: number) {
    for (const q of this.zones) {
      q.t += dt;
      if (q.t < q.T) continue;
      const test = q.k === 'ball' ? (x: number, z: number) => Math.hypot(x - q.x, z - q.z) < q.r + 0.12
        : q.k === 'half' ? (x: number) => (q.x < 0 ? x < 0.05 : x > -0.05) : (x: number) => Math.abs(x - q.x) < q.r + 0.1;
      const f = this.frac(test);
      const rage = this.boss && this.boss.t > CFG.boss.enrageAfter ? 1.8 : 1;
      const n = f > 0 ? this.lose(this.boss ? Math.max(1, this.count * f * q.hit * rage) : Math.min(this.count - 1, this.count * f * q.hit), q.x, q.z, test) : 0;
      this.events.push({ e: 'land', z: q, n });
      if (this.phase === 'lost') return;
    }
    if (this.zones.length) this.zones = this.zones.filter((q) => q.t < q.T);
  }

  private hitBoss(d: number, x: number) {
    const b = this.boss!;
    if (b.dead || b.t < CFG.boss.intro * 0.6) return;
    b.hp -= d;
    if (b.hit < 0.5) this.events.push({ e: 'bosshit', x });
    b.hit = 1;
    if (b.hp <= 0) { b.hp = 0; b.dead = true; for (const m of this.mobs) if (!m.dead) { m.dead = true; this.events.push({ e: 'mobdead', id: m.id, x: m.x, z: m.z, k: m.k, r: m.r }); } this.events.push({ e: 'bossdead' }); this.win(); }
  }

  private doBoss(dt: number) {
    const b = this.boss!; const B = CFG.boss;
    const was = b.t; b.t += dt; b.hit = Math.max(0, b.hit - dt * 7);
    if (was < B.enrageAfter && b.t >= B.enrageAfter) this.events.push({ e: 'enrage' });
    const H = B.heat; if (b.t > H.after && Math.floor(b.t / H.every) !== Math.floor(was / H.every)) { this.lose(Math.max(1, this.count * H.share), this.x, this.z); if (this.count <= 0) return; }
    if (this.level.end.sway) b.x = Math.sin(Math.max(0, b.t - B.intro) * 0.95) * this.level.end.sway;
    if (b.t < b.next || !this.level.end.atk.length) return;
    const atk = this.level.end.atk[b.atkI++ % this.level.end.atk.length];
    b.next = b.t + b.interval;
    b.interval = Math.max(B.intervalMin, b.interval * B.ramp);
    const sz = b.z - 1; const r = this.rng;
    if (atk === 'ball') this.addZone('ball', clamp(this.x + r.range(-0.4, 0.4), -2.9, 2.9), this.z + r.range(-0.3, 0.3), B.ballR, B.warn, b.x + r.range(-1, 1), sz, B.ballHit);
    else if (atk === 'volley') { const c = clamp(this.x, -1.4, 1.4); for (const o of r.chance(0.5) ? [-1.9, 0.2] : [-0.2, 1.9]) this.addZone('ball', clamp(c + o, -3, 3), this.z + r.range(-0.6, 0.6), B.ballR * 0.92, B.warn + Math.abs(o) * 0.08, b.x + o, sz, B.ballHit); }
    else if (atk === 'sweep') { const s = this.x > 0 ? -1 : 1; for (let i = 0; i < 4; i++) this.addZone('ball', s * (-2.7 + i * 1.8), this.z, B.ballR * 0.85, B.warn + i * 0.3, b.x, sz, B.sweepHit); }
    else if (atk === 'lane') this.addZone('lane', clamp(this.x + r.range(-0.3, 0.3), -2.4, 2.4), this.z, B.laneW, B.warn * 1.1, b.x, sz, B.laneHit);
    else if (atk === 'half') this.addZone('half', this.x < 0 ? -1.65 : 1.65, this.z, 1.65, B.warn * 1.35, 0, sz, B.halfHit);
    else { const n = 3; for (let i = 0; i < n; i++) { const m = this.addMob('vlam', (i - 1) * 1.7, b.z - 2.2, this.level.end.mhp, 0); m.dmg = Math.max(1, Math.round(this.count * 0.07)); m.awake = true; } }
  }
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function clone(g: GateDef): GateDef { return g.k === 'lock' ? { ...g, r: clone(g.r) } : { ...g }; }
function slotList(from: number, n: number) { const v = visible(from), out: number[] = []; for (let i = v - 1; i >= 0 && out.length < Math.min(n, 14); i--) out.push(i); return out; }
