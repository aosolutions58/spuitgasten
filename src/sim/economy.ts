import { CFG, upgradeCost, type UpgradeKind } from '../config';
import type { LevelDef, RunStats } from './types';

export type Upgrades = Record<UpgradeKind, number>;
export const KINDS: UpgradeKind[] = ['crew', 'power', 'rate'];
export const statsFor = (u: Upgrades): RunStats => ({
  crew: 1 + u.crew * CFG.upgrades.crew.per,
  power: 1 + u.power * CFG.upgrades.power.per,
  rate: 1 + u.rate * CFG.upgrades.rate.per,
});
export function reward(level: Pick<LevelDef, 'id' | 'end'>, won: boolean, stars: number, progress: number, replay: boolean) {
  const c = CFG.coins;
  let v = (c.base + c.perLevel * Math.min(level.id, 80)) * (level.end.t === 'boss' ? c.boss : 1);
  v *= won ? 1 + c.star * (stars - 1) : c.lose * Math.max(0.25, progress);
  if (replay) v *= c.replay;
  return Math.max(5, Math.round(v));
}
/** Koop steeds de goedkoopste upgrade, zoals een gewone speler ongeveer doet. */
export function buyCheapest(u: Upgrades, coins: number): number {
  for (;;) {
    const k = KINDS.filter((q) => u[q] < CFG.upgrades[q].max).sort((a, b) => upgradeCost(a, u[a]) - upgradeCost(b, u[b]))[0];
    if (!k || upgradeCost(k, u[k]) > coins) return coins;
    coins -= upgradeCost(k, u[k]); u[k]++;
  }
}
const cache: Upgrades[] = [];
/** Upgrades die een normale speler ongeveer heeft bij de start van level n (alles één keer gewonnen, 2 sterren). */
export function expectedUpgrades(n: number): Upgrades {
  if (!cache.length) {
    const u: Upgrades = { crew: 0, power: 0, rate: 0 }; let coins = 0;
    for (let i = 1; i <= 400; i++) {
      cache[i] = { ...u };
      coins += reward({ id: i, end: { t: i % 10 ? 'mini' : 'boss' } as LevelDef['end'] }, true, 2, 1, false);
      coins = buyCheapest(u, coins);
    }
  }
  return cache[Math.min(400, Math.max(1, n))];
}
export function starsFor(level: LevelDef, crew: number) { return crew >= level.stars[1] ? 3 : crew >= level.stars[0] ? 2 : 1; }
/** Stille hulp na een paar keer verliezen op hetzelfde level. */
export const mercy = (fails: number) => 1 + Math.min(CFG.mercy.max, Math.max(0, fails - CFG.mercy.after + 1) * CFG.mercy.per);
