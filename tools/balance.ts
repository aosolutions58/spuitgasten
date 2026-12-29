/** Laat bots de hele campagne spelen met zelf verdiende upgrades en controleert de balans. */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import data from '../src/data/levels.json';
import { idle, play, type Skill } from '../src/sim/bot';
import { buyCheapest, expectedUpgrades, mercy, reward, starsFor, statsFor, type Upgrades } from '../src/sim/economy';
import { endlessLevel } from '../src/sim/levels';
import type { LevelDef } from '../src/sim/types';

const LAST = 80, MAX_TRIES = 40;
type Row = { id: number; tries: number; first: number; time: number; stuck: number; giveup: number; stars: number };
/** een campagne: elk level proberen tot het lukt, munten uitgeven tussendoor, nooit oude levels herhalen */
function campaign(skill: Skill, seed: number): Row[] {
  const u: Upgrades = { crew: 0, power: 0, rate: 0 }; let coins = 0; const rows: Row[] = [];
  for (let id = 1; id <= LAST; id++) {
    const l = id <= 50 ? (data as unknown as LevelDef[])[id - 1] : endlessLevel(id);
    const row: Row = { id, tries: 0, first: 0, time: 0, stuck: 0, giveup: 0, stars: 0 };
    for (;;) {
      row.tries++;
      const st0 = statsFor(u); st0.power *= mercy(row.tries - 1);
      const r = play(l, st0, skill, seed * 1000 + row.tries * 17 + id);
      if (r.stuck) row.stuck++;
      const st = r.won ? starsFor(l, r.crew) : 0;
      coins = buyCheapest(u, coins + reward(l, r.won, st, r.progress, false));
      if (r.won) { row.first = row.tries === 1 ? 1 : 0; row.time = r.time; row.stars = st; break; }
      if (row.tries >= MAX_TRIES) { row.giveup = 1; break; }
    }
    rows.push(row);
  }
  return rows;
}
const arg = process.argv[2];
if (arg) {
  const k = +arg.slice(1);
  for (let s = 0; s < 6; s++) console.log('@@' + JSON.stringify({ skill: k % 2 ? 'slordig' : 'goed', rows: campaign(k % 2 ? 'slordig' : 'goed', 1 + k * 10 + s) }));
} else {
  const res: { skill: Skill; rows: Row[] }[] = [];
  await Promise.all([0, 1, 2, 3].map((k) => new Promise<void>((ok) => {
    const c = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), 'k' + k], { stdio: ['ignore', 'pipe', 'inherit'] });
    let b = ''; c.stdout.on('data', (d) => (b += d)); c.on('close', () => { for (const l of b.split('\n')) if (l.startsWith('@@')) res.push(JSON.parse(l.slice(2))); ok(); });
  })));
  let bad = 0;
  console.log('level | goed: 1e keer, pogingen, sterren, tijd | slordig: 1e keer, pogingen, max');
  for (let id = 1; id <= LAST; id++) {
    const f = (s: Skill) => res.filter((r) => r.skill === s).map((r) => r.rows[id - 1]);
    const g = f('goed'), l = f('slordig'), av = (a: Row[], q: (r: Row) => number) => a.reduce((x, r) => x + q(r), 0) / a.length;
    const stuck = [...g, ...l].reduce((a, r) => a + r.stuck, 0), give = [...g, ...l].reduce((a, r) => a + r.giveup, 0);
    const lv = id <= 50 ? (data as unknown as LevelDef[])[id - 1] : endlessLevel(id), still = [-2.6, -1.65, -0.8, -0.01, 0.01, 0.8, 1.65, 2.6].filter((x) => idle(lv, statsFor(expectedUpgrades(id)), x)).length;
    const flag = still > (id > 50 ? 1 : 0) ? ' STILSTAAN WINT ' + still + '/8' : stuck ? ' VASTGELOPEN' : give ? ' ONMOGELIJK' : av(g, (r) => r.tries) > 2.6 ? ' ZWAAR' : '';
    if (flag) bad++;
    console.log(`${String(id).padStart(3)} | ${(av(g, (r) => r.first) * 100).toFixed(0).padStart(3)}% ${av(g, (r) => r.tries).toFixed(1)} ${av(g, (r) => r.stars).toFixed(1)}★ ${av(g, (r) => r.time).toFixed(0)}s | ${(av(l, (r) => r.first) * 100).toFixed(0).padStart(3)}% ${av(l, (r) => r.tries).toFixed(1)} ${Math.max(...l.map((r) => r.tries))}${flag}`);
  }
  console.log(bad ? `${bad} levels vragen aandacht` : 'Alle levels in orde');
}
