/** Bouwt src/data/levels.json uit de bouwtekeningen en stemt elk level af met de bot. */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BLUEPRINTS } from '../src/data/blueprints';
import { play, type Skill } from '../src/sim/bot';
import { expectedUpgrades, statsFor } from '../src/sim/economy';
import { buildLevel, worldOf } from '../src/sim/levels';
import type { LevelDef } from '../src/sim/types';

const RUNS = 40, SHARDS = 4;
const run = (l: LevelDef, s: Skill, n = RUNS) => { const st = statsFor(expectedUpgrades(l.id)); return Array.from({ length: n }, (_, i) => play(l, st, s, i + 1)); };
const rate = (l: LevelDef, s: Skill) => run(l, s).filter((r) => r.won).length / RUNS;
/** gewenste winstkans van goed spel; golvend, eindbazen zijn het zwaarst */
const target = (id: number) => { const pos = (id - 1) % 10; const base = [0.97, 0.94, 0.9, 0.94, 0.88, 0.95, 0.88, 0.93, 0.86, 0.8][pos]; return id <= 3 ? 0.99 : Math.max(0.78, base - (id / 50) * 0.05); };
function tune(i: number) {
  const id = i + 1; let mob = 1, best: LevelDef | null = null, gs = 0, sl = 0, end = 1;
  const make = (e: number, st: [number, number] = [1, 1]) => buildLevel(id, BLUEPRINTS[i], worldOf(id), { end: e, mob, stars: st });
  for (; mob > 0.35; mob *= 0.9) if (rate(make(0.3), 'goed') >= target(id)) break; // loopstuk moet eerlijk zijn
  const boss = BLUEPRINTS[i].includes('| baas'), wave = BLUEPRINTS[i].includes('| golf');
  let lo = 0.3, hi = id <= 3 ? 1 : wave ? 2.2 : boss ? 1.45 : 1.5; // bovengrens houdt gevechten kort genoeg
  for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (rate(make(m), 'goed') >= target(id)) lo = m; else hi = m; }
  end = lo;
  const wins = run(make(end), 'goed').filter((r) => r.won).map((r) => r.crew).sort((a, b) => a - b);
  const q = (f: number) => wins[Math.floor(wins.length * f)] ?? 1;
  best = make(end, [Math.max(2, Math.round(q(0.5) * 0.55)), Math.max(3, Math.round(q(0.4) * 0.95))]);
  gs = rate(best, 'goed'); sl = rate(best, 'slordig');
  const t = run(best, 'goed', 12); const avg = (f: (r: (typeof t)[0]) => number) => t.reduce((a, r) => a + f(r), 0) / t.length;
  const line = `${String(id).padStart(2)} ${best.end.t.padEnd(5)} mob ${mob.toFixed(2)} eind ${end.toFixed(2)} goed ${(gs * 100).toFixed(0)}% slordig ${(sl * 100).toFixed(0)}% ploeg ${q(0.5)} tijd ${avg((r) => r.time).toFixed(0)}s baas ${avg((r) => r.boss).toFixed(0)}s hp ${best.end.hp}`;
  return { best, line };
}
const shard = process.argv[2];
if (shard !== undefined) {
  for (let i = +shard; i < BLUEPRINTS.length; i += SHARDS) console.log('@@' + JSON.stringify(tune(i)));
} else {
  const res: { best: LevelDef; line: string }[] = [];
  await Promise.all(Array.from({ length: SHARDS }, (_, k) => new Promise<void>((ok, bad) => {
    const c = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), String(k)], { stdio: ['ignore', 'pipe', 'inherit'] });
    let buf = ''; c.stdout.on('data', (d) => (buf += d));
    c.on('close', (code) => { if (code) return bad(new Error('shard ' + k)); for (const l of buf.split('\n')) if (l.startsWith('@@')) res.push(JSON.parse(l.slice(2))); ok(); });
  })));
  res.sort((a, b) => a.best.id - b.best.id);
  console.log(res.map((r) => r.line).join('\n'));
  writeFileSync(new URL('../src/data/levels.json', import.meta.url), '[\n' + res.map((r) => JSON.stringify(r.best)).join(',\n') + '\n]\n');
}
