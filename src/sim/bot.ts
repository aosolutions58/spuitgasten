/** Speelt een level zonder beeld. 'goed' kiest slim en ontwijkt, 'slordig' reageert traag en gokt vaak. */
import { CFG } from '../config';
import { Rng } from './rng';
import { applyGate, crewRadius, Sim, slideX, solid } from './sim';
import type { Gate, GateDef, LevelDef, RunStats } from './types';

export type Skill = 'goed' | 'slordig';
/** Iemand die nooit stuurt en op plek x blijft staan: mag geen level kunnen winnen. */
export function idle(level: LevelDef, stats: RunStats, x: number, seed = 1) {
  const sim = new Sim(level, stats, seed); while (sim.phase !== 'won' && sim.phase !== 'lost' && sim.time < 200) { sim.steer(x); sim.step(); sim.events.length = 0; } return sim.phase === 'won';
}
const P = { goed: { react: 0.24, wrong: 0.05, dodge: 0.88, noise: 0.18, aim: 0.95 }, slordig: { react: 0.6, wrong: 0.38, dodge: 0.3, noise: 0.7, aim: 0.5 } };

export function play(level: LevelDef, stats: RunStats, skill: Skill, seed: number, maxTime = 200) {
  const sim = new Sim(level, stats, seed), r = new Rng(seed * 31 + level.id * 7), p = P[skill];
  let think = 0; const choice = new Map<number, boolean>(), dodge = new Map<number, boolean>(), aim = new Map<number, boolean>();
  const want = (m: Map<number, boolean>, id: number, c: number) => { if (!m.has(id)) m.set(id, r.chance(c)); return m.get(id)!; };
  const value = (g: GateDef, dist: number): number => {
    const c = sim.count, t = Math.min(dist, CFG.water.range) / CFG.crew.speed;
    if (g.k === 'add') return c + g.v + CFG.water.gateGain * Math.sqrt(c * sim.power) * sim.rate * t * 0.7;
    if (g.k === 'lock') return g.v < sim.dps * t * 0.85 ? value(g.r, 0) : c * 0.75;
    if (g.k === 'rate' || g.k === 'power') return c * (1 + g.v);
    return applyGate(g, c);
  };
  while (sim.phase !== 'won' && sim.phase !== 'lost' && sim.time < maxTime) {
    think -= CFG.step;
    if (think <= 0) {
      think = p.react * r.range(0.7, 1.3);
      let x = sim.x; const R = crewRadius(sim.count);
      const g: Gate | undefined = sim.gates.find((q) => !q.done && q.z > sim.z);
      const gd = g ? g.z - sim.z : 99;
      const mobs = sim.mobs.filter((m) => !m.dead && !solid(m.k) && m.z > sim.z - 0.5 && m.z - sim.z < 22 && want(aim, m.id, p.aim)).sort((a, b) => a.z - b.z);
      const it = sim.items.find((q) => !q.done && q.k !== 'munt' && q.z > sim.z && q.z - sim.z < 20);
      const m = mobs[0];
      if (g && gd < 21 && (!m || m.z > g.z || gd < 9)) {
        let side = value(g.r, gd) > value(g.l, gd) ? 1 : 0;
        if (g.swap) { const flips = Math.floor((sim.time + gd / CFG.crew.speed) / g.swap) - Math.floor(sim.time / g.swap); if (flips % 2) side = 1 - side; }
        if (want(choice, g.id, p.wrong)) side = 1 - side;
        const edge = side ? CFG.road.half : -CFG.road.half; const dv = g.move ? Math.sin((sim.time + gd / CFG.crew.speed) * 1.5 + g.id) * g.move : 0;
        x = (dv + edge) / 2;
      } else if (m) x = m.x;
      else if (it) x = it.x;
      else if (sim.boss) x = sim.boss.x;
      for (const b of sim.mobs) if (solid(b.k) && !b.hold && (!g || b.z < g.z + 1) && b.z - sim.z < 19 && b.z > sim.z - 1 && want(dodge, b.id, p.dodge)) x = (b.k === 'schuif' ? slideX(b.t + (b.z - sim.z) / CFG.crew.speed, b.phase) : b.x) > 0 ? -3 : 3;
      const z = sim.zones.filter((q) => (sim.boss || gd > 8 || q.z < sim.z + gd - 4) && want(dodge, q.id, p.dodge)).sort((a, b) => (a.T - a.t) - (b.T - b.t))[0];
      if (z) {
        const near = Math.abs(z.x - sim.x) < z.r + R + 0.2;
        if (z.k === 'half') x = z.x < 0 ? 3 : -3; else if (near) x = z.x > 0.1 ? z.x - z.r - R - 0.2 : z.x < -0.1 ? z.x + z.r + R + 0.2 : sim.x > 0 ? 3 : -3;
        else x = sim.x;
      }
      sim.steer(x + r.range(-p.noise, p.noise));
    }
    sim.step(); sim.events.length = 0;
  }
  return { won: sim.phase === 'won', stuck: sim.phase !== 'won' && sim.phase !== 'lost', crew: sim.count, time: sim.time, progress: sim.progress, boss: sim.boss ? sim.boss.t : 0 };
}
