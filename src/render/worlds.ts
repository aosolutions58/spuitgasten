/** Kleurregie en decor per wereld. Elke strook decor herhaalt zich naadloos. */
import { Rng } from '../sim/rng';
import { Geo } from './geo';

export const STRIP = 96, CHUNK = 16, CHUNKS = STRIP / CHUNK;
export interface World { sky: [number, string][]; fog: number; near: number; far: number; sun: number; sunI: number; sunPos: [number, number, number]; hemiS: number; hemiG: number; hemiI: number; rim: number; road: number; line: number; curb: number; ground: number; roller: 'roller' | 'sneeuwbal' }
export const WORLDS: World[] = [
  { sky: [[0, '#4a3aa8'], [0.22, '#a04fb4'], [0.42, '#ff7f7a'], [0.6, '#ffc487']], fog: 0xffb48a, near: 50, far: 116, sun: 0xffe0b0, sunI: 2.5, sunPos: [-7, 13, 5], hemiS: 0xffd2d8, hemiG: 0x8a6aa8, hemiI: 1.75, rim: 0xffc09a, road: 0x635f8f, line: 0xffe9c9, curb: 0xffd3a8, ground: 0xc9908a, roller: 'roller' },
  { sky: [[0, '#1f7fe0'], [0.35, '#6cc8ff'], [0.6, '#d3f5ff']], fog: 0xbdeaff, near: 50, far: 116, sun: 0xfff4d6, sunI: 2.7, sunPos: [7, 14, 5], hemiS: 0xe2f6ff, hemiG: 0x7a93b5, hemiI: 1.8, rim: 0xffffff, road: 0x7583a6, line: 0xffe27a, curb: 0xffc93a, ground: 0x23a9cf, roller: 'roller' },
  { sky: [[0, '#6a86e8'], [0.32, '#a9bcff'], [0.6, '#ffe0ee']], fog: 0xe6e6ff, near: 46, far: 116, sun: 0xfff0dc, sunI: 2.1, sunPos: [-7, 13, 5], hemiS: 0xeaf2ff, hemiG: 0x9fb0e0, hemiI: 1.8, rim: 0xffffff, road: 0x7f92c4, line: 0xf4f8ff, curb: 0xffffff, ground: 0xe9f2ff, roller: 'sneeuwbal' },
  { sky: [[0, '#5a2348'], [0.3, '#b8443e'], [0.6, '#ffa257']], fog: 0xf08f58, near: 44, far: 116, sun: 0xffc07a, sunI: 2.4, sunPos: [6, 13, 5], hemiS: 0xffc9a0, hemiG: 0x5a6a4a, hemiI: 1.65, rim: 0xff9a4a, road: 0x6f5a66, line: 0xd9a878, curb: 0x6f9a48, ground: 0x54803f, roller: 'roller' },
  { sky: [[0, '#0a0e33'], [0.32, '#2a2670'], [0.6, '#7a4aa8']], fog: 0x4a3f92, near: 46, far: 116, sun: 0xfff0f4, sunI: 2.9, sunPos: [-6, 14, 6], hemiS: 0xc4ceff, hemiG: 0x6a4f9f, hemiI: 2.0, rim: 0x7ad8ff, road: 0x454b80, line: 0x5ff0e0, curb: 0xffb02e, ground: 0x2f3566, roller: 'roller' },
];

/** Zelfde wereld, ander licht en weer: elke drie levels een andere sfeer, en de baas krijgt zijn eigen lucht. */
export type Weer = '' | 'regen' | 'sneeuw' | 'storm' | 'vonken' | 'blad' | 'vuurvlieg';
export interface Sfeer extends World { weer: Weer }
const LICHT: (Partial<World> & { weer: Weer })[][] = [
  [ { weer: '' },
    { weer: 'blad', sky: [[0, '#2f86e8'], [0.35, '#86cdfb'], [0.6, '#fff0cf']], fog: 0xffe3c0, sun: 0xfff2d0, sunI: 2.7, sunPos: [6, 14, 5], hemiS: 0xe8f2ff, hemiG: 0xa88a8a, hemiI: 1.8, rim: 0xffffff },
    { weer: 'vuurvlieg', sky: [[0, '#12103f'], [0.32, '#3c2f86'], [0.6, '#b0609e']], fog: 0x6f4a92, sun: 0xd6d0ff, sunI: 2.3, hemiS: 0xb8b4ff, hemiG: 0x7a4a8a, hemiI: 1.8, rim: 0xffb0e0 },
    { weer: 'vonken', sky: [[0, '#3a0f3a'], [0.3, '#a82f4a'], [0.6, '#ff8f4a']], fog: 0xe0704a, sun: 0xffb08a, sunI: 2.6, hemiS: 0xffb0a0, hemiG: 0x7a3a6a, hemiI: 1.7, rim: 0xff8a5a } ],
  [ { weer: '' },
    { weer: '', sky: [[0, '#4a4ab8'], [0.3, '#e8789a'], [0.6, '#ffd59a']], fog: 0xffc09a, sun: 0xffd2a0, sunI: 2.6, sunPos: [-7, 12, 5], hemiS: 0xffd8d0, hemiG: 0x6a7aa8, hemiI: 1.7, rim: 0xffd0a0 },
    { weer: 'regen', sky: [[0, '#33507a'], [0.35, '#6a8cae'], [0.6, '#b4cbd8']], fog: 0x9db6c8, near: 38, sun: 0xe0ecff, sunI: 1.9, hemiS: 0xcfe0f2, hemiG: 0x5f7a95, hemiI: 1.9, rim: 0xe0f4ff },
    { weer: 'regen', sky: [[0, '#0f1f4a'], [0.32, '#2f4f8a'], [0.6, '#d0705a']], fog: 0x6a5f86, sun: 0xffc0a0, sunI: 2.4, hemiS: 0xb0c4f0, hemiG: 0x5a5a8a, hemiI: 1.8, rim: 0xff9a6a } ],
  [ { weer: 'sneeuw' },
    { weer: 'sneeuw', sky: [[0, '#0f1748'], [0.3, '#2f4aa0'], [0.6, '#7ac8d8']], fog: 0x6a8cc8, sun: 0xd8e4ff, sunI: 2.0, hemiS: 0xa8c4ff, hemiG: 0x6a7ad0, hemiI: 1.8, rim: 0x9affea },
    { weer: 'storm', sky: [[0, '#8fa0c8'], [0.35, '#c0cce6'], [0.6, '#eef2fb']], fog: 0xdfe6f5, near: 24, far: 100, sun: 0xffffff, sunI: 1.7, hemiS: 0xf0f5ff, hemiG: 0xb0bcd8, hemiI: 1.9, rim: 0xffffff },
    { weer: 'sneeuw', sky: [[0, '#3f2f7a'], [0.32, '#b86a9a'], [0.6, '#ffc08a']], fog: 0xe8a8a8, sun: 0xffd0a0, sunI: 2.3, hemiS: 0xffd8e0, hemiG: 0x8a7ac0, hemiI: 1.7, rim: 0xffc0a0 } ],
  [ { weer: 'blad', sky: [[0, '#2f9ad8'], [0.33, '#a8e0d8'], [0.6, '#fff0b8']], fog: 0xe8edb8, sun: 0xfff4c8, sunI: 2.6, hemiS: 0xeaf8d8, hemiG: 0x5a7a4a, hemiI: 1.75, rim: 0xfff0a0 },
    { weer: 'vonken' },
    { weer: 'vuurvlieg', sky: [[0, '#0a1f38'], [0.32, '#1f4a5a'], [0.6, '#c86a3a']], fog: 0x4f5548, sun: 0xc8d8ff, sunI: 2.1, hemiS: 0xa8c8d8, hemiG: 0x5a5a3a, hemiI: 1.8, rim: 0xffa05a },
    { weer: 'vonken', sky: [[0, '#2a0a18'], [0.3, '#9a1f1f'], [0.6, '#ff7a2a']], fog: 0xd85a2a, near: 40, sun: 0xffa060, sunI: 2.6, hemiS: 0xffa888, hemiG: 0x6a3a3a, hemiI: 1.7, rim: 0xff7a2a } ],
  [ { weer: 'vuurvlieg' },
    { weer: 'regen', sky: [[0, '#06182e'], [0.32, '#14506a'], [0.6, '#5fd0b0']], fog: 0x2f7a86, sun: 0xd8fff4, sunI: 2.5, hemiS: 0xa8f0e8, hemiG: 0x3f5a8a, hemiI: 1.9, rim: 0x5ff0d0 },
    { weer: 'vuurvlieg', sky: [[0, '#2a1250'], [0.32, '#8a2f8a'], [0.6, '#ff8a6a']], fog: 0xa8507a, sun: 0xffd8d0, sunI: 2.7, hemiS: 0xf0b8e0, hemiG: 0x6a4f9f, hemiI: 1.9, rim: 0xff9ad0 },
    { weer: 'vonken', sky: [[0, '#12061f'], [0.3, '#5a1440'], [0.6, '#f0502f']], fog: 0x8a2f4a, sun: 0xffc0b0, sunI: 2.8, hemiS: 0xe0a8d0, hemiG: 0x5a3a7a, hemiI: 1.9, rim: 0xff6a4a } ],
];
export const moodOf = (id: number) => { const p = (id - 1) % 10; return p === 9 ? 3 : Math.floor(p / 3) % 3; };
const zacht = (c: string) => { const n = parseInt(c.slice(1), 16), v = [n >> 16, (n >> 8) & 255, n & 255], l = v[0] * 0.3 + v[1] * 0.55 + v[2] * 0.15; return '#' + v.map((q) => Math.round(q + (l - q) * 0.3).toString(16).padStart(2, '0')).join(''); };
const zachtN = (n: number) => parseInt(zacht('#' + n.toString(16).padStart(6, '0')).slice(1), 16);
/** Lucht en mist iets minder fel dan in de tabel, zodat de ploeg en de vijanden eruit springen. */
export const sfeer = (w: number, mood: number): Sfeer => { const s = { ...WORLDS[w], ...LICHT[w][mood] }; return { ...s, sky: s.sky.map(([o, c]) => [o, zacht(c)]), fog: zachtN(s.fog), hemiS: zachtN(s.hemiS), hemiG: zachtN(s.hemiG) }; };

function roadBase(g: Geo, w: World, i: number, k: number) {
  const mid = -(k + 0.5) * CHUNK; g.at(0, 0, 0).cube(7.7, 0.2, CHUNK, { p: [0, -0.1, mid], c: w.road });
  for (const s of [-1, 1]) { g.cube(0.34, 0.26, CHUNK, { p: [s * 4.0, -0.02, mid], c: w.curb }); g.cube(0.09, 0.02, CHUNK, { p: [s * 3.55, 0.005, mid], c: w.line, glow: 0.25 });
    g.cube(60, 0.2, CHUNK, { p: [s * 34.1, (i === 1 ? -0.5 : -0.14) - 0.1, mid], c: w.ground });
    if (i === 1) g.cube(4.6, 0.6, CHUNK, { p: [s * 6.4, -0.3, mid], c: 0xb9c4d9 }); if (i === 0) g.cube(2.6, 0.24, CHUNK, { p: [s * 5.4, -0.11, mid], c: 0xf0b89a }); }
  if (i !== 4) for (let z = 1.5; z < CHUNK; z += 4) g.cube(0.14, 0.02, 1.7, { p: [0, 0.005, -k * CHUNK - z], c: w.line, glow: 0.2 });
}
type P = (g: Geo, r: Rng) => void;
const WIN = 0xffe28a;
const house = (cols: number[], roof: number[], lit = 0.55): P => (g, r) => {
  const w = r.range(3.2, 4.4), h = r.range(4.5, 10), d = 4.2, c = r.pick(cols), rf = r.pick(roof);
  g.box(w, h, d, { p: [0, h / 2, 0], c, c2: c }, 0.16); g.box(w + 0.3, 0.3, d + 0.3, { p: [0, h, 0], c: rf }, 0.1);
  if (r.chance(0.4)) g.cone(w * 0.72, 1.9, { p: [0, h + 1.05, 0], r: [0, Math.PI / 4, 0], c: rf }, 4); else { g.box(1.0, 0.7, 1.0, { p: [r.range(-0.8, 0.8), h + 0.45, 0], c: 0xe8dcd8 }, 0.08); }
  const rows = Math.floor((h - 1.6) / 1.35);
  for (let y = 0; y < rows; y++) for (const z of [-1.25, 0, 1.25]) { const on = r.chance(lit); g.cube(0.06, 0.78, 0.66, { p: [w / 2 + 0.01, 2.2 + y * 1.35, z], c: on ? WIN : 0x5f6aa8, glow: on ? 0.9 : 0 }); }
  for (let y = 0; y < rows; y++) for (const x of [-w / 4, w / 4]) { const on = r.chance(lit); g.cube(0.66, 0.78, 0.06, { p: [x, 2.2 + y * 1.35, d / 2 + 0.01], c: on ? WIN : 0x5f6aa8, glow: on ? 0.9 : 0 }); }
  g.cube(0.08, 1.4, 0.9, { p: [w / 2, 0.7, 0], c: 0x6a3b4a }); g.box(0.9, 0.14, d * 0.8, { p: [w / 2 + 0.4, 1.65, 0], r: [0, 0, -0.25], c: r.pick([0xff5a5a, 0x3fc7b5, 0xffc24a]) }, 0.05, 1);
};
const lamp = (c: number): P => (g) => { g.cyl(0.07, 0.1, 3.3, { p: [0, 1.65, 0], c: 0x3a3f66 }, 7); g.caps(0.055, 0.8, { p: [0.36, 3.3, 0], r: [0, 0, Math.PI / 2 - 0.2], c: 0x3a3f66 }, 5); g.ball(0.2, { p: [0.78, 3.2, 0], c, glow: 1 }, 9, 7); };
const tree = (a: number, b: number): P => (g, r) => { const s = r.range(0.85, 1.25); g.cyl(0.13 * s, 0.18 * s, 1.1 * s, { p: [0, 0.55 * s, 0], c: 0x7a4a35 }, 7); g.ball(0.85 * s, { p: [0, 1.75 * s, 0], c: a, c2: b }, 10, 8); g.ball(0.55 * s, { p: [0.45 * s, 1.35 * s, 0.25], c: a, c2: b }, 8, 6); g.ball(0.5 * s, { p: [-0.4 * s, 1.5 * s, -0.2], c: a, c2: b }, 8, 6); };
const pine = (a: number, b: number, snow = false, burn = 0): P => (g, r) => { const s = r.range(0.9, 1.7), fire = r.chance(burn); g.cyl(0.14 * s, 0.2 * s, 0.8 * s, { p: [0, 0.4 * s, 0], c: 0x5e3a2a }, 7); for (let i = 0; i < 3; i++) { g.cone((1.05 - i * 0.25) * s, 1.25 * s, { p: [0, (1.1 + i * 0.72) * s, 0], c: a, c2: b }, 9); if (snow) g.cone((0.72 - i * 0.18) * s, 0.72 * s, { p: [0, (1.42 + i * 0.72) * s, 0], c: 0xffffff }, 9); } if (fire) for (let i = 0; i < 4; i++) g.flame(0.32 * s, 1.1 * s, { p: [Math.cos(i * 2.2) * 0.5 * s, (0.9 + i * 0.55) * s, Math.sin(i * 2.2) * 0.5 * s + 0.2], c: 0xffc52e, c2: 0xff3c1e, part: 0 }, 6); };
const car: P = (g, r) => { const c = r.pick([0xff5a5a, 0x3fb5ff, 0xffc93a, 0x5fd68a, 0xffffff]); g.box(1.05, 0.5, 2.2, { p: [0, 0.48, 0], c }, 0.2, 3); g.box(0.88, 0.45, 1.15, { p: [0, 0.86, 0.05], c: 0x35406e, c2: 0x7a8ac8 }, 0.18, 3); g.box(0.84, 0.08, 1.0, { p: [0, 1.08, 0.05], c }, 0.04, 1); for (const x of [-0.5, 0.5]) { for (const z of [-0.68, 0.68]) g.cyl(0.23, 0.23, 0.16, { p: [x, 0.24, z], r: [0, 0, Math.PI / 2], c: 0x2a2d48 }, 10); g.ball(0.09, { p: [x * 0.66, 0.52, 1.09], c: 0xff4a4a, glow: 0.9 }, 6, 5); } };
const bush = (a: number, b: number): P => (g, r) => { for (let i = 0; i < 3; i++) g.ball(r.range(0.3, 0.5), { p: [(i - 1) * 0.42, 0.26, r.range(-0.15, 0.15)], c: a, c2: b }, 8, 6); };
const cont: P = (g, r) => { const n = r.int(1, 3); for (let i = 0; i < n; i++) { const c = r.pick([0xf2553d, 0xff9f2e, 0x2fb39a, 0x3a7be0, 0xf2c637]); const off = r.range(-0.2, 0.2); g.box(2.3, 2.1, 5.2, { p: [0, 1.08 + i * 2.14, off], c }, 0.07, 1); for (let k = 0; k < 9; k++) g.cube(0.05, 1.7, 0.16, { p: [1.16, 1.08 + i * 2.14, off - 2.2 + k * 0.55], c, c2: 0xffffff }); g.cube(1.9, 1.75, 0.06, { p: [0, 1.08 + i * 2.14, off + 2.62], c: 0xffffff, c2: c }); } };
const crane: P = (g) => { const y = 0xffb92e; for (const x of [-1.5, 1.5]) for (const z of [-1.3, 1.3]) g.box(0.35, 9, 0.35, { p: [x, 4.5, z], c: y }, 0.08, 1); g.box(3.6, 0.5, 3.2, { p: [0, 5, 0], c: y }, 0.1, 1); g.box(2.2, 1.6, 2.2, { p: [0, 9.6, 0], c: 0xe8edf5 }, 0.2); g.box(0.5, 0.5, 9.5, { p: [0, 10.8, 2], c: y }, 0.1, 1); g.box(11, 0.5, 0.5, { p: [2.4, 10.4, 0], c: y }, 0.1, 1); g.cyl(0.04, 0.04, 4, { p: [6, 8.3, 0], c: 0x3a3f66 }, 5); g.box(1.5, 1.0, 1.6, { p: [6, 6, 0], c: 0xf2553d }, 0.08); g.ball(0.18, { p: [0, 10.6, 0], c: 0xff4a4a, glow: 1 }, 6, 5); };
const boat: P = (g, r) => { const c = r.pick([0xff5a4a, 0xffffff, 0x2f6fd0]); g.add(new Geo().cyl(1.0, 0.6, 0.9, { c }, 14).build(), { p: [0, 0.2, 0], s: [1, 1, 2.2], c, c2: 0xffffff }); g.box(1.1, 0.9, 1.3, { p: [0, 1.05, 0.4], c: 0xffffff }, 0.15); g.box(1.2, 0.14, 1.45, { p: [0, 1.55, 0.4], c: 0xff8a2e }, 0.06, 1); g.cube(1.14, 0.3, 0.9, { p: [0, 1.15, 0.4], c: 0x35406e }); };
const bollard: P = (g) => { g.cyl(0.18, 0.24, 0.55, { p: [0, 0.27, 0], c: 0x3a3f66 }, 9); g.cyl(0.28, 0.28, 0.14, { p: [0, 0.58, 0], c: 0xffc93a }, 9); };
const buoy: P = (g) => { g.ball(0.45, { p: [0, 0, 0], c: 0xff4a3a }, 9, 7); g.cone(0.25, 0.9, { p: [0, 0.7, 0], c: 0xffffff, c2: 0xff4a3a }, 8); };
const wave: P = (g, r) => { for (let i = 0; i < 3; i++) g.caps(0.07, r.range(0.8, 2), { p: [r.range(-1, 1), -0.33, i * 1.3], r: [0, 0, Math.PI / 2], c: 0xbff4ff, glow: 0.6 }, 5); };
const chalet: P = (g, r) => { const c = r.pick([0xb8603a, 0xd98a4a, 0xa84a3f, 0x5f86c4]), w = 3.6, h = r.range(2.6, 3.6); g.box(w, h, 3.6, { p: [0, h / 2, 0], c, c2: c }, 0.12); for (const s of [-1, 1]) { g.box(2.9, 0.26, 4.4, { p: [s * 1.12, h + 0.72, 0], r: [0, 0, -s * 0.72], c: 0x7a4632 }, 0.08, 1); g.box(2.95, 0.34, 4.5, { p: [s * 1.12, h + 0.98, 0], r: [0, 0, -s * 0.72], c: 0xffffff }, 0.15); } g.cone(1.9, 1.5, { p: [0, h + 0.6, 0], r: [0, Math.PI / 4, 0], c }, 4); g.box(0.55, 1.4, 0.55, { p: [0.9, h + 1.6, -0.8], c: 0x9a5a4a }, 0.06, 1); g.box(0.7, 0.2, 0.7, { p: [0.9, h + 2.35, -0.8], c: 0xffffff }, 0.08); for (const z of [-0.95, 0.95]) { g.cube(0.08, 1.0, 0.9, { p: [w / 2, 1.6, z], c: 0xfff3da }); g.cube(0.1, 0.8, 0.7, { p: [w / 2 + 0.01, 1.6, z], c: 0xffd166, glow: 0.95 }); } for (const x of [-0.9, 0.9]) g.cube(0.75, 0.8, 0.1, { p: [x, 1.6, 1.81], c: 0xffd166, glow: 0.95 }); };
const snowman: P = (g) => { g.ball(0.55, { p: [0, 0.45, 0], c: 0xd8e8fb, c2: 0xffffff }, 10, 8); g.ball(0.38, { p: [0, 1.15, 0], c: 0xd8e8fb, c2: 0xffffff }, 10, 8); g.ball(0.28, { p: [0, 1.65, 0], c: 0xffffff }, 9, 7); g.cone(0.07, 0.35, { p: [0, 1.65, 0.38], r: [Math.PI / 2, 0, 0], c: 0xff8a2e }, 6); g.cyl(0.2, 0.2, 0.34, { p: [0, 1.98, 0], c: 0x31365c }, 9); g.cyl(0.33, 0.33, 0.06, { p: [0, 1.83, 0], c: 0x31365c }, 10); g.torus(0.3, 0.08, { p: [0, 1.4, 0], r: [Math.PI / 2, 0, 0], c: 0xe23b4a }, 10, 5); };
const fence = (c: number, top?: number): P => (g) => { for (let i = 0; i < 4; i++) { g.box(0.16, 0.85, 0.16, { p: [0, 0.42, i * 0.85 - 1.3], c }, 0.04, 1); if (top) g.ball(0.13, { p: [0, 0.88, i * 0.85 - 1.3], s: [1, 0.6, 1], c: top }, 6, 4); } for (const y of [0.32, 0.62]) g.box(0.09, 0.13, 3.4, { p: [0, y, 0], c }, 0.03, 1); };
const mound: P = (g, r) => { g.ball(r.range(0.8, 1.6), { p: [0, 0, 0], s: [1.2, 0.45, 1.3], c: 0xd3e4fa, c2: 0xffffff }, 10, 7); };
const rock: P = (g, r) => { g.ball(r.range(0.4, 0.9), { p: [0, 0.2, 0], r: [r.range(0, 1), r.range(0, 3), 0], s: [1.2, 0.75, 1], c: 0x6a5f6a, c2: 0xa8939a }, 6, 4); };
const stump: P = (g, r) => { const h = r.range(1.4, 3.8); g.cyl(0.16, 0.3, h, { p: [0, h / 2, 0], c: 0x3a2622, c2: 0x5a3a30 }, 7); g.caps(0.08, 0.6, { p: [0.28, h * 0.65, 0], r: [0, 0, -0.9], c: 0x3a2622 }, 5); g.flame(0.26, 0.9, { p: [0, h - 0.1, 0], c: 0xffc52e, c2: 0xff3c1e, part: 0 }, 7); };
const log: P = (g) => { g.cyl(0.32, 0.32, 2.4, { p: [0, 0.32, 0], r: [Math.PI / 2, 0, 0.2], c: 0x7a4a30 }, 9); g.cyl(0.25, 0.25, 0.04, { p: [0, 0.32, 1.2], r: [Math.PI / 2, 0, 0], c: 0xe0aa72 }, 9); };
const fern: P = (g) => { for (let i = 0; i < 6; i++) g.cone(0.12, 0.8, { p: [Math.cos(i) * 0.18, 0.3, Math.sin(i) * 0.18], r: [Math.sin(i) * 0.7, 0, -Math.cos(i) * 0.7], c: 0x3f7a35, c2: 0x9ad05a }, 4); };
const tank: P = (g, r) => { const c = r.pick([0x7f8fd6, 0xc86a8a, 0x5fb0b8]); g.cyl(1.7, 1.7, 3.6, { p: [0, 1.8, 0], c, c2: 0xc9d3ff }, 18); g.dome(1.7, { p: [0, 3.6, 0], s: [1, 0.4, 1], c: 0xc9d3ff }, 0.5, 18, 5); for (const y of [0.9, 2.7]) g.torus(1.72, 0.08, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: 0xffb02e, glow: 0.35 }, 20, 5); g.ball(0.18, { p: [0, 4.4, 0], c: 0xff4a5a, glow: 1 }, 7, 5); };
const stack: P = (g, r) => { const h = r.range(8, 13); g.cyl(0.65, 1.05, h, { p: [0, h / 2, 0], c: 0x55609e, c2: 0x8a96d8 }, 13); for (let i = 0; i < 2; i++) g.cyl(0.72 + i * 0.05, 0.75 + i * 0.05, 0.7, { p: [0, h - 0.8 - i * 1.6, 0], c: 0xff5a6a }, 13); g.flame(0.55, 2.0, { p: [0, h, 0], c: 0xffd83a, c2: 0xff3c1e, part: 0 }, 8); };
const plant: P = (g, r) => { const h = r.range(4, 7.5), w = 4.2; g.box(w, h, 5, { p: [0, h / 2, 0], c: 0x3d4580, c2: 0x5a66ad }, 0.14); for (let i = 0; i < 3; i++) g.box(w, 1.1, 0.3, { p: [0, h + 0.3, -1.7 + i * 1.7], r: [0.6, 0, 0], c: 0x6f7cc9 }, 0.05, 1); const c = r.pick([0xffb84a, 0x5ff0e0, 0xff7ab0]); for (let y = 1.5; y < h - 0.8; y += 1.3) for (const z of [-1.6, -0.55, 0.55, 1.6]) if (r.chance(0.7)) g.cube(0.08, 0.6, 0.7, { p: [w / 2, y, z], c, glow: 1 }); for (let y = 1.5; y < h - 0.8; y += 1.3) for (const x of [-1.2, 0, 1.2]) if (r.chance(0.7)) g.cube(0.75, 0.6, 0.08, { p: [x, y, 2.5], c, glow: 1 }); };
const pipes: P = (g) => { for (const [y, c] of [[0.35, 0x7f8fd6], [0.85, 0xffb02e]] as const) { g.cyl(0.2, 0.2, 5, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c }, 9); for (const z of [-1.6, 1.6]) g.torus(0.21, 0.07, { p: [0, y, z], c: 0xdfe6ff }, 10, 5); } };
const drums: P = (g, r) => { for (let i = 0; i < 3; i++) g.cyl(0.3, 0.3, 0.85, { p: [(i % 2) * 0.62, 0.43, i * 0.5], c: r.pick([0x3fb5c8, 0xffb02e, 0xc85a8a]) }, 11); };

const SETS: { near: [P, number][]; mid: P[]; far: P[]; ground: P[] }[] = [
  { near: [[lamp(0xffe9a0), 12], [tree(0xd9576a, 0xffa25e), 8], [car, 11], [bush(0xb04a72, 0xff8f70), 7]], mid: [house([0xf08a6a, 0xf2b06a, 0xd96a86, 0xb56ab0, 0xf7cf96], [0x7a4a86, 0xa8506a, 0x5a4a92])], far: [house([0xb8628a, 0x9a5aa8, 0xd97a7a], [0x6a4a92], 0.35)], ground: [] },
  { near: [[bollard, 6], [lamp(0xffffff), 16], [pipes, 19]], mid: [cont, cont, boat, cont], far: [crane, boat, cont, boat], ground: [wave, wave, buoy] },
  { near: [[fence(0xa8714a, 0xffffff), 3.6], [lamp(0xffe08a), 15], [snowman, 27], [pine(0x2f7a72, 0x4fa88f, true), 9]], mid: [chalet, pine(0x2f7a72, 0x4fa88f, true), chalet], far: [pine(0x3f8a8a, 0x6fb8a8, true), mound, chalet], ground: [mound, mound] },
  { near: [[fern, 4], [rock, 11], [log, 21], [stump, 10], [bush(0x3f6a30, 0x86b34a), 6]], mid: [pine(0x2f5f35, 0x5f9a3f, false, 0.4), stump, pine(0x2f5f35, 0x6fa844, false, 0.2)], far: [pine(0x35603a, 0x7a9a40, false, 0.5), pine(0x35603a, 0x5f9a3f, false, 0.2)], ground: [fern, rock] },
  { near: [[lamp(0x6ff5ff), 11], [pipes, 8], [drums, 9], [fence(0x6f7cc9), 5]], mid: [plant, tank, plant], far: [stack, plant, tank], ground: [drums] },
];

const CALM = 0.52, TINT = [0xc79aa0, 0x9fb4c8, 0xb4c0dc, 0x8f9a78, 0x7f86b8];
/** Bouwt een strook decor in stukken, zodat wat buiten beeld is niet getekend wordt. */
export function buildStrip(i: number, detail = 1) {
  const gs = Array.from({ length: CHUNKS }, () => { const g = new Geo(); g.detail = detail; g.plain = !detail; g.calm = CALM; g.tint.set(TINT[i]); return g; }), w = WORLDS[i], r = new Rng(900 + i), set = SETS[i];
  gs.forEach((g, k) => roadBase(g, w, i, k));
  const put = (p: P, x: number, y: number, z: number, ry: number, s = 1) => { const g = gs[Math.min(CHUNKS - 1, Math.floor(z / CHUNK))]; g.at(x, y, -z, ry, s); p(g, r); };
  for (const s of [-1, 1]) {
    const ry = s > 0 ? Math.PI : 0;
    for (const [p, every] of set.near) { const o = r.range(0, every); for (let z = o; z < STRIP - 1; z += every) put(p, s * (4.75 + r.range(0, 0.8)), 0, z, ry); }
    const mx = i === 1 ? 7.6 : i === 3 ? 7.2 : 8.8;
    for (let z = 2; z < STRIP - 2; z += i === 3 ? 3.1 : i === 1 ? 6.6 : 5.2) { const p = r.pick(set.mid), wet = p === boat; put(p, s * (wet ? 11 : mx + r.range(0, 0.9)), wet ? -0.4 : 0, z, ry); }
    for (let z = 3; z < STRIP - 3; z += i === 3 ? 3.4 : 7.4) { const x = s * r.range(14.5, 18), k = r.range(1.1, 1.5); put(r.pick(set.far), x, i === 1 ? -0.4 : 0, z, ry, k); }
    if (set.ground.length) for (let k = 0; k < 16; k++) { const x = s * r.range(i === 1 ? 10 : 6.6, 13), z = r.range(1, STRIP - 2); put(r.pick(set.ground), x, 0, z, 0); }
  }
  return gs.map((g) => g.build());
}
