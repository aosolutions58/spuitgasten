/** Zet een bouwtekening om in een leveldefinitie (pure data). Dezelfde code maakt de eindeloze levels. */
import { CFG } from '../config';
import { BLUEPRINTS } from '../data/blueprints';
import { expectedUpgrades, statsFor } from './economy';
import { idle } from './bot';
import { Rng } from './rng';
import type { AttackKind, GateDef, LevelDef, LevelEvent, MobKind } from './types';

const MOB: Record<string, MobKind> = { v: 'vlam', s: 'vonk', g: 'groot', o: 'olie', f: 'vogel', h: 'lasser', b: 'sneeuwbal', x: 'vat', c: 'spuwer' };
/** hp en schade per monster, als deel van de verwachte slagkracht (per seconde) en ploeg op dat punt */
const HP: Record<MobKind, number> = { vlam: 0.12, vonk: 0.06, groot: 0.85, olie: 0.26, vogel: 0.24, lasser: 0.6, sneeuwbal: 0, vat: 0.14, blok: 0, schuif: 0, spuwer: 0.3 };
const DMG: Record<MobKind, number> = { vlam: 0.07, vonk: 0.06, groot: 0.34, olie: 0.15, vogel: 0.12, lasser: 0.22, sneeuwbal: 0, vat: 0, blok: 0, schuif: 0, spuwer: 0.12 };
const ATK: Record<string, AttackKind> = { B: 'ball', V: 'volley', L: 'lane', H: 'half', M: 'minions', S: 'sweep' };

/** Golvende moeilijkheid: na een zwaar level volgt een makkelijker level. */
export function difficulty(n: number) {
  const m = Math.min(n, 50), pos = (n - 1) % 10;
  const wave = [-0.16, -0.05, 0.04, -0.08, 0.08, -0.1, 0.08, -0.04, 0.12, 0.2][pos];
  return 0.66 + 0.5 * Math.pow(m / 50, 0.7) + wave * Math.min(1, 0.5 + n / 30) + Math.min(0.25, Math.max(0, n - 50) * 0.004);
}

function round(v: number) { const a = Math.abs(v); const s = a >= 200 ? 10 : a >= 40 ? 5 : 1; return Math.round(v / s) * s; }

function formation(f: string, n: number, r: Rng): [number, number][] {
  const o: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const c = i - (n - 1) / 2;
    if (f === 'i') o.push([c * Math.min(1.25, 5.4 / Math.max(1, n - 1)), 0]);
    else if (f === 'v') o.push([c * Math.min(0.95, 5.4 / Math.max(1, n - 1)), Math.abs(c) * 0.9]);
    else if (f === 'l') o.push([-2.3 + (i % 2) * 1.0, Math.floor(i / 2) * 1.3]);
    else if (f === 'r') o.push([2.3 - (i % 2) * 1.0, Math.floor(i / 2) * 1.3]);
    else if (f === 'b') { const w = n > 9 ? 4 : 3; o.push([((i % w) - (w - 1) / 2) * (w === 4 ? 1.35 : 1.6), Math.floor(i / w) * 1.7]); }
    else if (f === 'z') o.push([(i % 2 ? 1 : -1) * r.range(0.9, 2.3), i * (n > 4 ? 1.7 : 3.4)]);
    else if (f === 'c') { const a = (i / n) * Math.PI * 2; o.push([Math.cos(a) * 1.8, 1.8 + Math.sin(a) * 1.8]); }
    else if (f === 'm') o.push([0, i * 3]);
    else o.push([n === 1 ? r.pick([-0.9, 0, 0.9]) : c * (3.6 / n) + r.range(-0.2, 0.2), i * 3.6]);
  }
  return o;
}

const runTime = (id: number, end: string) => (end === 'golf' ? CFG.pace.wave : CFG.pace.run) + Math.min(4, id * 0.08);
const endT0 = (tail: string) => tail.split(/\s+/)[0];
/** Hoeveel ruimte een onderdeel krijgt: zware groepen iets meer, bonussen weinig. */
const weight = (t: string) => {
  if (/^[HD]\//.test(t)) return 0.4;
  if (/^[PC]\//.test(t)) return 0.45;
  if (/^[WS]\//.test(t)) return t[2] === 'z' ? 0.95 : 0.7;
  if (/^[a-zA-Z][~!]?$/.test(t)) return t[0] === 'e' || t[0] === 'u' ? 0.85 : 1;
  const heavy = [...t.matchAll(/([gohc])(\d+)/g)].reduce((a, m) => a + +m[2] * (m[1] === 'g' ? 0.3 : m[1] === 'h' ? 0.25 : m[1] === 'c' ? 0.12 : 0.08), 0);
  return Math.min(1.7, 0.95 + heavy);
};
/** Vult de bouwtekening aan met kleine poorten en groepjes, zodat er steeds iets te doen is. */
function fill(src: string[], id: number, end: string): string[] {
  const r = new Rng(id * 53 + 11), body = src.join(' '), out = src.map((t) => [t]);
  const kinds = ['v3/i', 'v4/v', 'v4/b']; if (/\bs|\+s/.test(body)) kinds.push('s4/i', 's5/z'); if (/o\d/.test(body)) kinds.push('o2/i'); if (/f\d/.test(body)) kinds.push('f1'); if (id > 2) kinds.push('c1', 'c1+v3/i'); if (id > 5) kinds.push('c2');
  const spots = src.map((t, i) => (/^[a-zA-Z][~!]?$|^[A-Z]\//.test(t) ? -1 : i)).filter((i) => i >= 0);
  // elk level krijgt zijn eigen extra's: bewoners redden, wegversperringen, schuivende karren, muntsporen
  extras(id).forEach((x, k, a) => out[spots[Math.min(spots.length - 1, Math.floor(((k + 0.55) / a.length) * spots.length))]].push(x));
  src = out.flat();
  const goal = (runTime(id, end) * CFG.crew.speed - 48) / CFG.pace.gap; let sum = src.reduce((a, t) => a + weight(t), 0);
  for (let k = 0; sum + 0.9 < goal && k < 12; k++) {
    // steeds om en om verdelen over het level
    const at = spots[Math.floor(((k * 0.618 + 0.3) % 1) * spots.length)], g = r.chance(id > 50 ? 0.95 : 0.65) ? 'u' : 'e', m = r.pick(kinds), s = id > 1 && r.chance(0.35) ? '~' : '';
    out[at].push(g + s, m); sum += weight(g) + weight(m);
  }
  return out.flat();
}

/** Welke extra's in welk level. Nieuwe dingen komen één voor één; daarna wisselt het per level. */
function extras(id: number): string[] {
  const s = id % 2 ? 'l' : 'r', o = id % 2 ? 'r' : 'l';
  if (id === 1) return ['C/z'];
  if (id === 2) return ['P/' + s, 'C/z', 'P/' + o];
  if (id === 3) return ['W/' + s, 'C/' + o, 'W/z', 'P/' + s];
  if (id === 4) return ['S/m', 'C/' + s, 'W/' + o, 'S/m'];
  switch (id % 7) {
    case 0: return ['S/m', 'C/z', 'S/m', 'P/' + s];
    case 1: return ['P/' + s, 'P/' + o, 'C/z', 'P/' + s];
    case 2: return ['W/z', 'C/' + s, 'W/' + o];
    case 3: return ['C/z', 'S/m', 'P/' + o];
    case 4: return ['W/' + s, 'P/' + o, 'W/z', 'C/m'];
    case 5: return ['C/z', 'C/' + s, 'P/' + o, 'C/z'];
    default: return ['S/m', 'W/' + s, 'C/' + o];
  }
}
const MINIS = BLUEPRINTS.map((b) => /\| mini/.test(b));
/** Kleine bazen wisselen elkaar af, dus nooit twee keer achter elkaar dezelfde. */
export const miniKind = (id: number) => 1 + (id > 50 ? id : MINIS.slice(0, id - 1).filter(Boolean).length) % 6;
const SWAY = [0, 0, 1.1, 1.5, 0.7, 0, 1.9];
const SIGN: AttackKind[][] = [[], [], ['sweep'], ['lane'], ['volley'], ['sweep'], ['sweep']];

export interface Tuning { end: number; mob: number; stars: [number, number]; salt?: number }

export function buildLevel(id: number, blueprint: string, world: number, tune: Tuning): LevelDef {
  const rng = new Rng(id * 131 + 7 + (tune.salt ?? 0) * 977);
  const [body, tail] = blueprint.split('|').map((s) => s.trim());
  const tokens = fill(body.split(/\s+/), id, endT0(tail));
  const ref = statsFor(expectedUpgrades(id));
  let c = ref.crew, pw = ref.power, rt = ref.rate * CFG.water.rate;
  const diff = difficulty(id) * tune.mob;
  const [endT, ...atkS] = tail.split(/\s+/);
  const weights = tokens.map(weight);
  const total = weights.reduce((a, b) => a + b, 0);
  const length = Math.round(runTime(id, endT) * CFG.crew.speed);
  const unit = (length - 48) / total;
  const events: LevelEvent[] = [];
  const hard = Math.min(1, 0.6 + id * 0.07); // foute poorten zijn in het begin milder
  let z = 34, lastSide = rng.chance(0.5) ? 1 : 0;
  tokens.forEach((tok, i) => {
    const at = Math.round(z * 10) / 10;
    if (/^[WSPC]\//.test(tok)) {
      const side = tok[2] === 'l' ? -1 : tok[2] === 'r' ? 1 : 0;
      if (tok[0] === 'W') for (const [j, q] of (side ? [side] : [lastSide ? 1 : -1, lastSide ? -1 : 1]).entries()) events.push({ t: 'mob', z: at + j * 17, x: q * 2.0, k: 'blok', hp: 1, dmg: 0 });
      else if (tok[0] === 'S') events.push({ t: 'mob', z: at + 1, x: 0, k: 'schuif', hp: 1, dmg: 0 });
      else if (tok[0] === 'P') { const v = Math.max(1, round(c * 0.06)); for (let j = 0; j < 3; j++) events.push({ t: 'item', z: at + j * 2.2, x: side * (2.5 - (j % 2) * 0.5), k: 'bewoner', v }); c += v * 1.5; }
      else for (let j = 0; j < 8; j++) events.push({ t: 'item', z: Math.round((at + j * 1.6) * 10) / 10, x: Math.round((side ? side * 2.1 : tok[2] === 'z' ? Math.sin(j * 0.8) * 2 : 0) * 100) / 100, k: 'munt', v: 1 });
    } else if (/^[HD]\//.test(tok)) {
      events.push({ t: 'item', z: at, x: tok[2] === 'l' ? -1.9 : tok[2] === 'r' ? 1.9 : rng.pick([-0.8, 0.8]), k: tok[0] === 'H' ? 'kraan' : 'drone' });
    } else if (/^[a-zA-Z][~!]?$/.test(tok)) {
      const G = CFG.water.gateGain * Math.sqrt(c) * Math.sqrt(pw) * rt * 1.45; // wat je er ongeveer bij kunt spuiten
      const plus = (f: number): GateDef => ({ k: 'add', v: Math.max(1, round(c * f * rng.range(0.85, 1.15) + 1)) });
      const min = (f: number): GateDef => ({ k: 'add', v: -Math.max(2, round(G * f * rng.range(0.85, 1.15) + c * 0.1)) });
      // echt fout: ook met water erop verlies je hier een flink deel van de ploeg
      const bad = (f: number): GateDef => ({ k: 'add', v: -Math.max(2, round((c * f * hard * 0.75 + G * 0.85) * rng.range(0.9, 1.15))) });
      const lock = (r: GateDef, s: number): GateDef => ({ k: 'lock', v: Math.max(3, round(c * pw * rt * s * Math.min(1.15, diff + 0.1))), r });
      const P: GateDef = { k: 'power', v: CFG.gates.powerBonus }, R: GateDef = { k: 'rate', v: CFG.gates.rateBonus };
      const x = (v: number): GateDef => ({ k: 'mul', v });
      let l: GateDef, r: GateDef;
      switch (tok[0]) {
        case 'e': l = plus(CFG.pace.minGate); r = plus(CFG.pace.maxGate * 1.3); break;
        case 'u': l = bad(0.32); r = plus(CFG.pace.maxGate * 1.3); break;
        case 'a': if (i && rng.chance(id > 50 ? 0.95 : 0.55)) l = bad(0.22); else l = plus(0.12); r = plus(0.7); break;
        case 'n': l = bad(0.35); r = plus(0.35); break;
        case 'N': l = min(0.4); r = min(1.1); break;
        case 'm': l = x(2); r = plus(0.55); break;
        case 't': l = x(3); r = min(0.8); break;
        case 'd': l = x(2); r = lock(x(3), 0.9); break;
        case 'p': l = P; r = plus(0.3); break;
        case 'r': l = R; r = plus(0.28); break;
        case 'q': l = P; r = R; break;
        case 'k': l = lock(x(2), 0.75); r = plus(0.25); break;
        case 'K': l = lock(x(3), 1.0); r = min(0.5); break;
        case 'L': l = lock(plus(1.4), 0.8); r = plus(0.3); break;
        default: throw new Error(`Onbekende poort ${tok} in level ${id}`);
      }
      const ev: Extract<LevelEvent, { t: 'gates' }> = { t: 'gates', z: at, l, r };
      if (tok[1] === '~') ev.move = Math.min(1.35, 0.95 + id * 0.02);
      if (tok[1] === '!') ev.swap = 1.6;
      events.push(ev);
      // verwacht pad: de beste kant, met een redelijke hoeveelheid water erop
      const val = (g: GateDef): number => g.k === 'add' ? Math.max(1, c + g.v + G * 0.65) : g.k === 'mul' ? c * g.v : g.k === 'lock' ? val(g.r) * 0.92 : c * 1.22;
      let best = val(l) >= val(r) ? l : r;
      // de goede kant wisselt meestal, zodat je steeds moet sturen
      const side = rng.chance(0.78) ? 1 - lastSide : lastSide; if ((best === l ? 0 : 1) !== side) [l, r] = [r, l]; lastSide = side; ev.l = l; ev.r = r; best = side ? r : l;
      const won = best.k === 'lock' ? best.r : best;
      if (won.k === 'power') pw *= 1 + won.v; else if (won.k === 'rate') rt *= 1 + won.v; else c = Math.max(1, val(best));
      c = Math.max(1, c * 0.97);
    } else {
      let off = 0;
      for (const part of tok.split('+')) {
        const m = /^([vsgofhbxc])(\d+)(?:\/([a-z]))?$/.exec(part);
        if (!m) throw new Error(`Onbekend monster ${part} in level ${id}`);
        const k = MOB[m[1]], n = +m[2];
        const dps = c * pw * rt;
        const crowd = 1 / Math.pow(Math.max(1, n / (k === 'vlam' || k === 'vonk' ? 5 : 1)), 0.45);
        for (const [fx, fz] of k === 'spuwer' ? Array.from({ length: n }, (_, j): [number, number] => [(m[3] === 'l' ? -1 : m[3] === 'r' ? 1 : (i + j) % 2 ? -1 : 1) * 2.2, j * 5]) : formation(m[3] ?? '', n, rng)) {
          const hp = Math.max(1, Math.round(dps * HP[k] * diff * crowd));
          events.push({ t: 'mob', z: Math.round((at + fz + (k === 'vat' ? 1.6 : off)) * 10) / 10, x: Math.round(Math.max(-2.7, Math.min(2.7, k === 'vat' && n === 1 ? 0 : fx)) * 100) / 100, k, hp: k === 'vat' ? Math.max(1, Math.round(dps * HP.vat)) : hp, dmg: k === 'vat' ? Math.max(3, Math.round(dps * 0.55)) : Math.max(1, Math.round(c * DMG[k] * (0.75 + diff * 0.3) * crowd)) });
        }
        if (k !== 'vat') off += k === 'groot' ? 2.6 : 1.2;
      }
    }
    z += weights[i] * unit;
  });
  if (endT === 'golf') {
    // het slot is steeds anders: blok, rijen, zwerm, flanken of iets van de wereld zelf
    const n = 8 + Math.floor(id / 8), dps = c * pw * rt * tune.end, D = difficulty(id), at = length - 22;
    const put = (k: MobKind, x: number, dz: number, h: number, d: number) => events.push({ t: 'mob', z: Math.round((at + dz) * 10) / 10, x: Math.round(Math.max(-2.7, Math.min(2.7, x)) * 100) / 100, k, hp: Math.max(1, Math.round(dps * h * D)), dmg: Math.max(1, Math.round(c * d)) });
    const form = id < 3 ? 0 : id % 5;
    if (form === 1) { for (let q = 0; q < 3; q++) formation('i', Math.round(n / 3) + 1, rng).forEach(([x]) => put('vlam', x, q * 4, 0.11, 0.07)); for (const q of [-1, 1]) put('groot', q * 1.5, 13, 0.45, 0.24); }
    else if (form === 2) { for (let q = 0; q < n + 3; q++) put('vonk', rng.range(-2.5, 2.5), q * 0.9, 0.085, 0.055); put('groot', 0, 13, 0.85, 0.4); }
    else if (form === 3) { for (let q = 0; q < n; q++) put('vlam', (q % 2 ? 1 : -1) * rng.range(1.5, 2.5), Math.floor(q / 2) * 1.9, 0.12, 0.07); put('groot', rng.pick([-1.2, 1.2]), 8, 0.5, 0.25); put('groot', 0, 14, 0.6, 0.3); }
    else if (form === 4 && world !== 1) {
      const k: MobKind = world === 2 ? 'olie' : world === 4 ? 'vogel' : 'vlam', m = Math.max(4, Math.round(n * (k === 'vlam' ? 1 : 0.55)));
      if (world === 3) put('sneeuwbal', rng.pick([-1.7, 1.7]), 2, 0, 0); if (world === 5) for (const q of [-1.8, 1.8]) put('schuif', q, 1, 0, 0);
      for (let q = 0; q < m; q++) put(k, ((q % 3) - 1) * 1.7, 2 + q * 1.5, k === 'vlam' ? 0.12 : 0.2, k === 'vlam' ? 0.07 : 0.12); put('groot', 0, 14, 0.75, 0.36);
    } else { formation('b', n, rng).forEach(([x, fz]) => put('vlam', x + rng.range(-0.2, 0.2), fz, 0.11, 0.07)); put('groot', 0, 10, 0.8, 0.4); }
  }
  const secs = endT === 'baas' ? 11 : 7;
  const mini = endT === 'mini' ? miniKind(id) : 0, atk = [...atkS.join('').split('').map((a) => ATK[a]), ...SIGN[mini]];
  const interval = Math.max(1.45, CFG.boss.interval - id * 0.016 + (endT === 'mini' ? 0.25 : 0));
  return {
    id, world, length, events: events.sort((a, b) => a.z - b.z),
    end: { t: endT === 'golf' ? 'wave' : endT === 'baas' ? 'boss' : 'mini', hp: endT === 'golf' ? 0 : Math.max(20, round(c * pw * rt * secs * tune.end)), atk, interval: Math.round(interval * 100) / 100, ...(mini ? { kind: mini, sway: SWAY[mini] } : {}), mhp: Math.max(1, Math.round(c * pw * rt * 0.12)) },
    stars: id > 50 ? [Math.round(c * 0.5), Math.round(c * 1.0)] : tune.stars,
  };
}

const ENDLESS_G = ['a', 'n', 'N', 'm', 'p', 'r', 'q', 'k', 'L', 'a~', 'n~', 'm~', 'a!', 'm!', 'k!'];
const ENDLESS_M = ['v10/b', 'v8/v', 's10/z', 'g2+v4/i', 'g3/i', 'o4/v', 'x2+v9/c', 'f5', 'h2', 'h1+g1', 'b2/z', 'v6/l+v6/r', 'g2+f2', 'o3/i+f2', 'x1+g2', 'c2+v6/v', 'c3', 'c2+g1'];
/** Eindeloze levels na level 50, altijd hetzelfde per nummer. */
const cache = new Map<number, LevelDef>();
export function endlessLevel(id: number): LevelDef {
  let l = cache.get(id); if (l) return l;
  // neem de eerste variant waarin stilstaan niet wint
  const st = statsFor(expectedUpgrades(id)); for (let salt = 0; salt < 5; salt++) { l = endlessTry(id, salt); if (![-2.6, -1.65, -0.01, 0.01, 1.65, 2.6].some((x) => idle(l!, st, x))) break; }
  cache.set(id, l!); return l!;
}
function endlessTry(id: number, salt: number): LevelDef {
  const r = new Rng(id * 7919);
  const parts: string[] = []; let last = '';
  let mult = 0;
  for (let i = 0; i < 6; i++) {
    let g = r.pick(ENDLESS_G);
    if (i === 1 || i === 4) g = r.pick(['m', 'k', 't', 'K', 'm~']);
    if (/^[mtkK]/.test(g)) mult++;
    if (mult > 4) g = 'a';
    let m = r.pick(ENDLESS_M); while (m === last) m = r.pick(ENDLESS_M); last = m;
    parts.push(g);
    if (i === 2 && r.chance(0.6)) parts.push(r.pick(['H/l', 'H/r', 'D/m', 'H/m']));
    parts.push(m);
  }
  const end = id % 10 === 0 ? 'baas ' + r.pick(['V S H B M', 'H B L S M', 'L V B H S']) : r.chance(0.6) ? 'mini ' + r.pick(['VB', 'LB', 'HV', 'VLH']) : 'golf';
  return buildLevel(id, parts.join(' ') + ' | ' + end, 1 + (Math.floor((id - 1) / 10) % 5), { ...endlessTune(end), salt });
}
function endlessTune(end: string): Tuning { return end[0] === 'b' ? { end: 0.62, mob: 0.42, stars: [60, 160] } : end[0] === 'm' ? { end: 0.75, mob: 0.45, stars: [60, 160] } : { end: 0.55, mob: 0.42, stars: [60, 160] }; }
export const worldOf = (id: number) => 1 + (Math.floor((id - 1) / 10) % 5);
export const blueprint = (id: number) => BLUEPRINTS[id - 1];
