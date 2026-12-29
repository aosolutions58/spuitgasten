/** Bouwt src/data/levels.json uit de bouwtekeningen en stemt elk level af met de bot. */
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BLUEPRINTS } from '../src/data/blueprints';
import { idle, play, type Skill } from '../src/sim/bot';
import { expectedUpgrades, statsFor } from '../src/sim/economy';
import { buildLevel, worldOf } from '../src/sim/levels';
import type { LevelDef } from '../src/sim/types';

const RUNS = 40, SHARDS = Math.max(2, cpus().length);
const run = (l: LevelDef, s: Skill, n = RUNS) => { const st = statsFor(expectedUpgrades(l.id)); return Array.from({ length: n }, (_, i) => play(l, st, s, i + 1)); };
const rate = (l: LevelDef, s: Skill) => run(l, s).filter((r) => r.won).length / RUNS;
/** gewenste winstkans van goed spel; golvend, eindbazen zijn het zwaarst */
const target = (id: number) => { const pos = (id - 1) % 10; const base = [0.97, 0.94, 0.9, 0.94, 0.88, 0.95, 0.88, 0.93, 0.86, 0.8][pos]; return id <= 3 ? 0.99 : Math.max(0.78, base - (id / 50) * 0.05); };
/** zoveel moet slordig spel nog winnen: ruim in het begin, daarna steeds minder */
const floor = (id: number) => (id % 10 === 0 ? 0.04 : Math.max(0.12, [0.6, 0.5, 0.4, 0.4, 0.3, 0.35, 0.28, 0.3, 0.2][id - 1] ?? 0.22 - id * 0.002));
const SPOTS = [-2.6, -1.65, -0.8, -0.01, 0.01, 0.8, 1.65, 2.6];
const still = (l: LevelDef) => { const st = statsFor(expectedUpgrades(l.id)); return SPOTS.filter((x) => idle(l, st, x)).length; };
function tune(i: number) {
  // acht varianten proberen tot stilstaan nergens wint en het verschil in kunde klopt
  let pick = tuneSalt(i, 0); for (let s = 1; s < 6 && (pick.st > 0 || pick.gs < target(i + 1) - 0.06 || pick.sl < floor(i + 1) - 0.06); s++) { const t = tuneSalt(i, s); const score = (q: typeof t) => q.st * 2 + Math.max(0, target(i + 1) - q.gs) * 4 + Math.max(0, floor(i + 1) - q.sl) * 4; if (score(t) < score(pick)) pick = t; }
  return { best: pick.best, line: pick.line };
}
function tuneSalt(i: number, salt: number) {
  const id = i + 1; let mob = 1, best: LevelDef | null = null, gs = 0, sl = 0, end = 1;
  const make = (e: number, st: [number, number] = [1, 1]) => buildLevel(id, BLUEPRINTS[i], worldOf(id), { end: e, mob, stars: st, salt });
  // zo zwaar als eerlijk kan: het loopstuk krijgt de helft van de foutmarge, het einde de rest
  const low = BLUEPRINTS[i].includes('| baas') ? 0.8 : BLUEPRINTS[i].includes('| mini') ? 0.65 : 0.55; // een baas of laatste golf moet altijd iets voorstellen
  let ml = 0.35, mh = 2.2; for (let k = 0; k < 6; k++) { mob = (ml + mh) / 2; if (rate(make(low), 'goed') >= target(id) * 0.6 + 0.4 && rate(make(low), 'slordig') >= floor(id) + 0.05) ml = mob; else mh = mob; } mob = ml;
  const boss = BLUEPRINTS[i].includes('| baas'), wave = BLUEPRINTS[i].includes('| golf');
  let lo = low, hi = wave ? 4 : boss ? 1.6 : 1.7; // bovengrens houdt gevechten kort genoeg
  for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (rate(make(m), 'goed') >= target(id) && rate(make(m), 'slordig') >= floor(id)) lo = m; else hi = m; }
  end = lo;
  const wins = run(make(end), 'goed').filter((r) => r.won).map((r) => r.crew).sort((a, b) => a - b);
  const q = (f: number) => wins[Math.floor(wins.length * f)] ?? 1;
  best = make(end, [Math.max(2, Math.round(q(0.5) * 0.55)), Math.max(3, Math.round(q(0.4) * 0.95))]);
  gs = rate(best, 'goed'); sl = rate(best, 'slordig');
  const t = run(best, 'goed', 12); const avg = (f: (r: (typeof t)[0]) => number) => t.reduce((a, r) => a + f(r), 0) / t.length;
  const st = still(best);
  const line = `${String(id).padStart(2)} ${best.end.t.padEnd(5)} mob ${mob.toFixed(2)} eind ${end.toFixed(2)} goed ${(gs * 100).toFixed(0)}% slordig ${(sl * 100).toFixed(0)}% ploeg ${q(0.5)} tijd ${avg((r) => r.time).toFixed(0)}s baas ${avg((r) => r.boss).toFixed(0)}s hp ${best.end.hp} stilstaan wint ${st}/${SPOTS.length} v${salt}`;
  return { best, line, st, gs, sl };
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
