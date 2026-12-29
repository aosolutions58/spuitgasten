/** Alle modellen, volledig in code gemaakt. Voorkant van monsters is +z (naar de speler), de ploeg kijkt naar -z. */
import { Geo, PART } from './geo';

const R = Math.PI;
/** detail 2 = van dichtbij (startscherm, kleine ploeg), 0 = grote ploeg */
export function firefighter(detail = 2) {
  const g = new Geo(); g.detail = detail; const coat = 0x2c3f8f, coat2 = 0x3a52b4, refl = 0xe9ff5c, red = 0xf02f2f, yel = 0xffc524, dark = 0x1c2140, skin = 0xffc79a;
  for (const [s, part] of [[-1, PART.legL], [1, PART.legR]] as const) {
    g.caps(0.105, 0.2, { p: [s * 0.13, 0.27, 0], c: coat, part, pivot: 0.42 });
    g.cyl(0.118, 0.118, 0.05, { p: [s * 0.13, 0.24, 0], c: refl, glow: 0.55, part, pivot: 0.42 }, 8);
    g.ball(0.125, { p: [s * 0.13, 0.09, -0.04], s: [0.95, 0.75, 1.35], c: dark, part, pivot: 0.42 }, 8, 6);
  }
  g.caps(0.235, 0.2, { p: [0, 0.6, 0], s: [1.08, 1, 0.9], c: coat, c2: coat2 }, 12);
  g.cyl(0.252, 0.262, 0.06, { p: [0, 0.5, 0], s: [1.08, 1, 0.92], c: refl, glow: 0.55 }, 14);
  g.cyl(0.24, 0.248, 0.05, { p: [0, 0.68, 0], s: [1.08, 1, 0.92], c: refl, glow: 0.55 }, 14);
  // zuurstoffles op de rug
  g.caps(0.115, 0.24, { p: [0, 0.62, 0.27], c: yel, c2: 0xffdf5e }, 10);
  g.cyl(0.121, 0.121, 0.04, { p: [0, 0.55, 0.27], c: 0xff8a1a }, 10);
  g.cyl(0.04, 0.05, 0.07, { p: [0, 0.88, 0.27], c: 0xaab4c8 }, 6);
  // hoofd en helm
  g.ball(0.19, { p: [0, 0.99, -0.02], c: skin }, 12, 8);
  g.dome(0.245, { p: [0, 1.02, 0], c: red, c2: 0xff5a4a, s: [1, 1.05, 1.08] }, 0.5, 14, 6);
  g.cyl(0.25, 0.3, 0.05, { p: [0, 1.02, 0.03], s: [1, 1, 1.2], c: 0xd62424 }, 14);
  g.torus(0.25, 0.034, { p: [0, 1.03, 0], r: [0, R / 2, R * 0.16], s: [1.05, 1.05, 1], c: 0xffd84a }, 14, 5, R * 0.68);
  g.torus(0.245, 0.018, { p: [0, 1.075, 0], r: [R / 2, 0, 0], s: [1.01, 1.09, 1], c: 0xffffff, glow: 0.5 }, 14, 4);
  g.cyl(0.075, 0.075, 0.03, { p: [0, 1.14, -0.235], r: [R / 2 - 0.35, 0, 0], c: 0xffd84a, glow: 0.3 }, 8);
  // gezicht (te zien bij winst)
  for (const s of [-1, 1]) g.ball(0.032, { p: [s * 0.075, 0.955, -0.2], s: [1, 1.35, 0.6], c: 0x2a1a1a }, 6, 5);
  g.torus(0.05, 0.012, { p: [0, 0.9, -0.19], r: [0.1, 0, R], c: 0x7a2a22 }, 8, 4, R);
  // armen, handschoenen en spuitmond
  for (const s of [-1, 1]) {
    g.caps(0.072, 0.22, { p: [s * 0.235, 0.64, -0.14], r: [-1.15, 0, s * -0.42], c: coat2 }, 7);
    g.ball(0.075, { p: [s * 0.1, 0.57, -0.33], c: yel }, 7, 5);
  }
  g.cyl(0.05, 0.05, 0.3, { p: [0, 0.6, -0.4], r: [R / 2, 0, 0], c: 0xd9dfec }, 8);
  g.cyl(0.055, 0.082, 0.14, { p: [0, 0.6, -0.58], r: [R / 2, 0, 0], c: red }, 8);
  g.tube([[0.06, 0.6, -0.26], [0.32, 0.47, -0.12], [0.34, 0.42, 0.16], [0.08, 0.5, 0.32]], 0.042, { c: 0xff8a3a }, 10, 5);
  return g.build();
}

type Pal = [number, number, number]; // onder, midden, top
const FIRE: Pal = [0xffd83a, 0xff8a1c, 0xff3c1e], BLUE: Pal = [0xd6fbff, 0x4aa8ff, 0x3a4cff];

function face(g: Geo, y: number, z: number, s: number, o: { mad?: number; teeth?: boolean; mouth?: number; brow?: number; iris?: number } = {}) {
  for (const k of [-1, 1]) {
    g.ball(0.13 * s, { p: [k * 0.155 * s, y, z], s: [0.9, 1.2, 0.55], c: 0xffffff, glow: 0.75, part: PART.eye, pivot: y }, 10, 8);
    g.ball(0.062 * s, { p: [k * 0.125 * s, y - 0.01 * s, z + 0.062 * s], s: [1, 1.25, 0.6], c: o.iris ?? 0x2b0d12, part: PART.eye, pivot: y }, 7, 6);
    g.caps(0.032 * s, 0.17 * s, { p: [k * 0.165 * s, y + 0.17 * s, z + 0.045 * s], r: [0, 0, k * (R / 2 + (o.mad ?? 0.42))], c: o.brow ?? 0x7a1208 }, 5);
  }
  const my = y - 0.27 * s, mw = (o.mouth ?? 1) * 0.13 * s;
  g.ball(mw, { p: [0, my, z + 0.02 * s], s: [1.25, 0.62, 0.5], c: 0x5c0d10, part: PART.mouth, pivot: my }, 10, 6);
  if (o.teeth) for (const k of [-1, 0, 1]) g.cone(0.035 * s, 0.07 * s, { p: [k * 0.075 * s, my + 0.045 * s, z + 0.075 * s], r: [R, 0, 0], c: 0xffffff, glow: 0.6 }, 4);
}
function flameBody(g: Geo, r: number, h: number, pal: Pal, n: number, y = 0) {
  g.flame(r, h * 0.62, { p: [0, y, 0], s: [1, 1, 0.9], c: pal[0], c2: pal[1] }, 14);
  g.flame(r * 0.86, h, { p: [0, y + r * 0.22, -r * 0.2], c: pal[1], c2: pal[2] }, 12);
  for (let i = 0; i < n; i++) { const a = (i / n) * R * 2 + 0.6, k = i % 2 ? 0.72 : 0.92; g.flame(r * 0.42, h * 0.72 * k, { p: [Math.cos(a) * r * 0.62, y + r * 0.25, Math.sin(a) * r * 0.5 - r * 0.12], r: [Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.42], c: pal[1], c2: pal[2] }, 7); }
}
export function vlam() { const g = new Geo(); g.detail = 1; flameBody(g, 0.42, 1.12, FIRE, 5); face(g, 0.46, 0.34, 1.05); for (const s of [-1, 1]) g.ball(0.1, { p: [s * 0.2, 0.05, 0.12], s: [1, 0.7, 1.4], c: 0xff6a18, glow: 0.6 }, 7, 5); return g.build(); }
export function vonk() {
  const g = new Geo(); g.detail = 1; g.ball(0.25, { p: [0, 0.42, 0], c: 0xffb21a, c2: 0xfff27a, glow: 0.9 }, 10, 8);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * R * 2; g.cone(0.1, 0.32, { p: [Math.cos(a) * 0.3, 0.42 + Math.sin(a) * 0.3, -0.04], r: [0, 0, a - R / 2], c: 0xff9a1a, c2: 0xffef6a, glow: 0.95 }, 5); }
  face(g, 0.47, 0.2, 0.72, { mad: 0.55 }); return g.build();
}
export function groot() {
  const g = new Geo(); flameBody(g, 0.98, 2.35, [0xffc52e, 0xff7416, 0xf02a18], 7); face(g, 1.05, 0.82, 2.2, { teeth: true, mouth: 1.25, mad: 0.5 });
  for (const s of [-1, 1]) { g.flame(0.3, 0.95, { p: [s * 0.95, 0.62, 0.15], r: [0.3, 0, -s * 0.75], c: 0xff8a1c, c2: 0xff3c1e }, 8); g.ball(0.23, { p: [s * 0.45, 0.1, 0.3], s: [1.1, 0.7, 1.4], c: 0xe8480f, glow: 0.5 }, 8, 6); }
  return g.build();
}
export function olie() {
  const g = new Geo(); g.ball(0.6, { p: [0, 0.42, 0], s: [1.05, 0.82, 0.95], c: 0x2b1b4a, c2: 0x6a4aa8 }, 16, 11);
  g.cyl(0.72, 0.85, 0.08, { p: [0, 0.04, 0], c: 0x2a1c44 }, 16); g.ball(0.12, { p: [-0.24, 0.76, 0.3], s: [1.4, 0.8, 0.6], c: 0xd9c8ff, glow: 0.8 }, 7, 5);
  for (const [x, z, h] of [[0, 0, 0.95], [-0.24, 0.02, 0.66], [0.25, -0.06, 0.72]]) g.flame(0.21, h, { p: [x, 0.7, z], c: 0xffc52e, c2: 0xff4a1e }, 8);
  face(g, 0.52, 0.5, 1.15, { brow: 0xff8a1c, iris: 0x7a1cff }); return g.build();
}
export function vogel() {
  const g = new Geo(); g.ball(0.36, { p: [0, 1.0, 0], s: [0.95, 0.9, 1.25], c: 0xffb82a, c2: 0xff5a1c, glow: 0.7 }, 12, 9);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.flame(0.17 - i * 0.012, 0.62, { p: [s * (0.28 + i * 0.2), 1.02, -0.05 + i * 0.05], r: [1.9, 0, -s * (0.5 + i * 0.12)], c: 0xffc52e, c2: 0xff3c1e, part: PART.wing }, 6);
  for (const k of [-1, 0, 1]) g.flame(0.13, 0.7, { p: [k * 0.12, 1.0, -0.35], r: [-1.5, 0, k * 0.4], c: 0xff8a1c, c2: 0xff2f1e }, 6);
  for (const k of [-1, 0, 1]) g.flame(0.08, 0.34, { p: [k * 0.08, 1.24, 0.12], r: [0, 0, -k * 0.4], c: 0xffd83a, c2: 0xff3c1e }, 6);
  g.cone(0.1, 0.26, { p: [0, 0.94, 0.52], r: [R / 2 + 0.2, 0, 0], c: 0xffe66a, glow: 0.4 }, 6); face(g, 1.09, 0.38, 0.85, { mouth: 0.01 }); return g.build();
}
export function lasser() {
  const g = new Geo(); g.caps(0.4, 0.42, { p: [0, 0.68, 0], c: 0x3a4a78, c2: 0x6b82bd }, 14); g.cyl(0.42, 0.42, 0.09, { p: [0, 0.38, 0], c: 0xffc524 }, 14); g.cyl(0.42, 0.42, 0.07, { p: [0, 1.0, 0], c: 0xffc524 }, 14);
  g.cyl(0.13, 0.16, 0.18, { p: [0, 1.28, 0], c: 0xd3dbea }, 8);
  for (const [x, h] of [[0, 0.95], [-0.13, 0.6], [0.13, 0.66]]) g.flame(0.19, h, { p: [x, 1.32, 0], c: BLUE[0], c2: BLUE[2], glow: 0.95 }, 8);
  for (const s of [-1, 1]) g.flame(0.13, 0.5, { p: [s * 0.42, 0.72, 0.05], r: [0.3, 0, -s * 1.1], c: BLUE[1], c2: BLUE[2], glow: 0.9 }, 7);
  g.flame(0.2, 0.42, { p: [0, 0.22, 0], r: [R, 0, 0], c: BLUE[0], c2: BLUE[1], glow: 0.9 }, 8);
  face(g, 0.76, 0.37, 1.05, { brow: 0x1b2450, iris: 0x1b3cff }); return g.build();
}
export function sneeuwbal() {
  const g = new Geo(); g.ball(1.02, { c: 0xe2f0ff, c2: 0xffffff }, 18, 13);
  for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 1 - (i / 11) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)); g.ball(0.26, { p: [Math.cos(a) * r * 0.88, y * 0.88, Math.sin(a) * r * 0.88], c: i % 3 ? 0xf4faff : 0xbfdcf7 }, 7, 5); }
  return g.build();
}
export function vat() {
  const g = new Geo(); g.cyl(0.44, 0.44, 1.0, { p: [0, 0.52, 0], c: 0xc81f2a, c2: 0xff4a3a }, 16);
  for (const y of [0.06, 0.36, 0.68, 0.99]) g.torus(0.445, 0.04, { p: [0, y, 0], r: [R / 2, 0, 0], c: 0x8e1420 }, 16, 5);
  g.cyl(0.4, 0.4, 0.03, { p: [0, 1.03, 0], c: 0xe8505a }, 14); g.cyl(0.07, 0.07, 0.08, { p: [0.18, 1.06, 0.08], c: 0x3b3f55 }, 7);
  g.cyl(0.26, 0.26, 0.05, { p: [0, 0.52, 0.43], r: [R / 2, 0, 0], c: 0xffd23a, glow: 0.6 }, 4); g.flame(0.1, 0.26, { p: [0, 0.39, 0.46], c: 0xff4a1e, c2: 0x8e1420, s: [1, 1, 0.3], part: 0 }, 7);
  return g.build();
}
export function hydrant() {
  const g = new Geo(); const c = 0xff3b3b, y = 0xffd23a; g.cyl(0.4, 0.44, 0.14, { p: [0, 0.07, 0], c: 0xb81f2c }, 14); g.cyl(0.29, 0.31, 0.7, { p: [0, 0.48, 0], c: 0xe62b33, c2: c }, 14);
  g.torus(0.31, 0.05, { p: [0, 0.8, 0], r: [R / 2, 0, 0], c: y }, 14, 6); g.dome(0.3, { p: [0, 0.82, 0], c, c2: 0xff7a6a }); g.cyl(0.08, 0.1, 0.14, { p: [0, 1.16, 0], c: y }, 6);
  for (const s of [-1, 1]) { g.cyl(0.14, 0.14, 0.26, { p: [s * 0.34, 0.58, 0], r: [0, 0, R / 2], c }, 10); g.cyl(0.17, 0.17, 0.09, { p: [s * 0.48, 0.58, 0], r: [0, 0, R / 2], c: y }, 6); }
  g.cyl(0.16, 0.16, 0.2, { p: [0, 0.55, 0.32], r: [R / 2, 0, 0], c }, 10); g.cyl(0.19, 0.19, 0.08, { p: [0, 0.55, 0.42], r: [R / 2, 0, 0], c: y }, 6); return g.build();
}
export function drone() {
  const g = new Geo(); g.ball(0.34, { s: [1.15, 0.72, 1.15], c: 0xe8303a, c2: 0xff6a5a }, 14, 9); g.ball(0.2, { p: [0, 0.03, -0.28], s: [1.1, 0.8, 0.8], c: 0x8ff0ff, glow: 0.7 }, 10, 7); g.cyl(0.35, 0.35, 0.05, { s: [1.13, 1, 1.13], c: 0xffd23a }, 16);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { g.caps(0.045, 0.42, { p: [x * 0.38, 0.05, z * 0.3], r: [0, z * x * 0.65, R / 2], c: 0x37407a }, 5); g.cyl(0.06, 0.06, 0.14, { p: [x * 0.6, 0.1, z * 0.46], c: 0x37407a }, 7); g.cyl(0.29, 0.29, 0.015, { p: [x * 0.6, 0.19, z * 0.46], c: 0xffffff, glow: 0.6 }, 14); }
  g.cyl(0.05, 0.08, 0.24, { p: [0, -0.24, -0.2], r: [-0.7, 0, 0], c: 0xcfd8ea }, 7); return g.build();
}
export function fireball() { const g = new Geo(); g.ball(0.42, { c: 0xffd83a, c2: 0xff7416, glow: 0.95 }, 12, 9); for (let i = 0; i < 6; i++) { const a = (i / 6) * R * 2; g.flame(0.2, 0.8, { p: [Math.cos(a) * 0.22, 0.1, Math.sin(a) * 0.22], r: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35], c: 0xff8a1c, c2: 0xff2f1e }, 7); } return g.build(); }
export function roller() { const g = new Geo(); g.cyl(0.62, 0.62, 1.9, { r: [0, 0, R / 2], c: 0x5a2f1c, c2: 0x8a4a26 }, 14); for (const s of [-1, 1]) { g.cyl(0.52, 0.52, 0.05, { p: [s * 0.96, 0, 0], r: [0, 0, R / 2], c: 0xffc07a }, 14); g.cyl(0.3, 0.3, 0.06, { p: [s * 0.97, 0, 0], r: [0, 0, R / 2], c: 0xd98a4a }, 12); } for (let i = 0; i < 14; i++) { const a = i * 2.4; g.flame(0.22, 0.62, { p: [((i % 5) - 2) * 0.38, Math.cos(a) * 0.5, Math.sin(a) * 0.5], r: [a, 0, 0], c: 0xffc52e, c2: 0xff3c1e, part: 0 }, 6); } return g.build(); }
export function coin() { const g = new Geo(); g.cyl(0.2, 0.2, 0.07, { r: [R / 2, 0, 0], c: 0xffc21f, glow: 0.35 }, 14); g.cyl(0.13, 0.13, 0.085, { r: [R / 2, 0, 0], c: 0xffe884, glow: 0.45 }, 12); return g.build(); }
export function barricade() {
  const g = new Geo(); const w = [0xc98544, 0xb87236, 0xd99a55];
  for (let i = 0; i < 4; i++) g.box(3.0, 0.42, 0.16, { p: [0, 0.42 + i * 0.52, 0], r: [0, 0, (i % 2 ? 1 : -1) * 0.025], c: w[i % 3] }, 0.07);
  for (const s of [-1, 1]) { g.box(0.3, 2.5, 0.2, { p: [s * 1.2, 1.2, -0.1], c: 0x9a5c2a }, 0.07); for (let i = 0; i < 4; i++) g.ball(0.05, { p: [s * 1.2, 0.42 + i * 0.52, 0.09], c: 0x54402e }, 6, 4); }
  g.box(3.1, 0.3, 0.14, { p: [0, 1.2, 0.1], r: [0, 0, 0.62], c: 0xa9672f }, 0.07); return g.build();
}
export function padlock() { const g = new Geo(); g.torus(0.23, 0.07, { p: [0, 0.24, 0], c: 0xdfe6f2 }, 14, 7, R); for (const s of [-1, 1]) g.cyl(0.07, 0.07, 0.18, { p: [s * 0.23, 0.17, 0], c: 0xdfe6f2 }, 7); g.box(0.74, 0.6, 0.26, { p: [0, -0.18, 0], c: 0xf5a80f, c2: 0xffd84a }, 0.13, 3); g.cyl(0.09, 0.09, 0.04, { p: [0, -0.12, 0.13], r: [R / 2, 0, 0], c: 0x6b3f06 }, 10); g.box(0.08, 0.2, 0.04, { p: [0, -0.26, 0.13], c: 0x6b3f06 }, 0.03, 1); return g.build(); }

/* ---------- bazen ---------- */
function hair(g: Geo, y: number, w: number, n: number, h: number, pal: Pal = FIRE, z = 0) { for (let i = 0; i < n; i++) { const t = i / (n - 1) - 0.5, k = 1 - Math.abs(t) * 0.7; g.flame(0.34 + 0.28 * k, h * (0.55 + 0.6 * k) * (i % 2 ? 0.82 : 1), { p: [t * w, y, z + (i % 2 ? -0.3 : 0.1)], r: [0, 0, -t * 0.5], c: pal[0], c2: pal[2] }, 9); } }
function bossFace(g: Geo, y: number, z: number, s: number, o: { iris?: number; teeth?: boolean; eyeC?: number; brow?: number; mouthW?: number } = {}) {
  for (const k of [-1, 1]) {
    g.ball(0.52 * s, { p: [k * 0.72 * s, y, z], s: [1, 1.05, 0.42], c: o.eyeC ?? 0xfff6c8, glow: 0.9, part: PART.eye, pivot: y }, 16, 12);
    g.ball(0.23 * s, { p: [k * 0.6 * s, y - 0.06 * s, z + 0.17 * s], s: [1, 1.15, 0.5], c: o.iris ?? 0xb0180c, part: PART.eye, pivot: y }, 10, 8);
    g.ball(0.07 * s, { p: [k * 0.6 * s - 0.08 * s, y + 0.05 * s, z + 0.28 * s], c: 0xffffff, glow: 1, part: PART.eye, pivot: y }, 6, 5);
    g.box(1.2 * s, 0.3 * s, 0.34 * s, { p: [k * 0.74 * s, y + 0.52 * s, z + 0.12 * s], r: [0, 0, k * 0.4], c: o.brow ?? 0x5a1a12 }, 0.13 * s);
  }
  const my = y - 1.05 * s, w = o.mouthW ?? 1;
  g.box(1.75 * s * w, 0.62 * s, 0.3 * s, { p: [0, my, z], c: 0x3a0a0e, part: PART.mouth, pivot: my }, 0.26 * s, 3);
  g.box(1.35 * s * w, 0.2 * s, 0.32 * s, { p: [0, my - 0.16 * s, z + 0.01], c: 0xff7a1c, glow: 0.9, part: PART.mouth, pivot: my }, 0.1 * s);
  if (o.teeth !== false) for (let i = 0; i < 5; i++) g.cone(0.13 * s, 0.27 * s, { p: [(i - 2) * 0.32 * s * w, my + 0.2 * s, z + 0.16 * s], r: [R, 0, 0], c: 0xffffff, glow: 0.45 }, 4);
}
export function bossGebouw() {
  const g = new Geo(); const wall = 0xd1402f, trim = 0xffcf87;
  g.box(5.0, 5.2, 2.6, { p: [0, 2.6, 0], c: 0x9a2733, c2: wall }, 0.22, 3); g.box(5.4, 0.4, 3.0, { p: [0, 5.2, 0], c: trim }, 0.14); g.box(5.3, 0.5, 2.9, { p: [0, 0.25, 0], c: 0x7d4a52 }, 0.14); g.box(5.12, 0.18, 2.72, { p: [0, 1.95, 0], c: trim }, 0.06);
  for (const x of [-2.02, 2.02]) for (const y of [1.2, 2.6, 4.3]) { g.box(0.62, 0.86, 0.12, { p: [x, y, 1.3], c: trim }, 0.08); g.box(0.44, 0.66, 0.14, { p: [x, y, 1.33], c: 0xff9a1c, c2: 0xffe25a, glow: 0.95 }, 0.06); g.flame(0.2, 0.75, { p: [x, y + 0.2, 1.42], c: 0xffc52e, c2: 0xff3c1e }, 7); }
  bossFace(g, 3.55, 1.34, 0.95, {}); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(0.2, 0.3, 0.05, { p: [s * (0.9 + i * 0.45), 1.05 + (i % 2) * 0.35, 1.31], c: 0x7f1f2c }, 0.03, 1);
  hair(g, 5.25, 4.4, 7, 2.6); for (const s of [-1, 1]) { g.box(0.5, 1.0, 0.5, { p: [s * 1.6, 5.8, -0.6], c: 0x8a3b36 }, 0.08); g.caps(0.3, 1.0, { p: [s * 2.9, 2.5, 0.4], r: [0.5, 0, s * 0.7], c: 0xb8443a }, 9); g.ball(0.5, { p: [s * 3.3, 1.85, 0.8], c: trim }, 10, 8); g.flame(0.36, 1.0, { p: [s * 3.3, 2.1, 0.8], c: 0xffc52e, c2: 0xff3c1e }, 8); }
  return g.build();
}
export function bossSchip() {
  const g = new Geo(); const hull = 0x24518f;
  g.add(new Geo().cyl(2.7, 1.5, 2.6, { c: hull }, 20).build(), { p: [0, 1.3, -0.6], s: [1, 1, 0.75], c: 0x1b3c74, c2: 0x3672bd }); g.cyl(1.62, 1.35, 0.6, { p: [0, 0.3, -0.6], s: [1, 1, 0.76], c: 0xd63a35 }, 20); g.torus(2.7, 0.13, { p: [0, 2.6, -0.6], r: [R / 2, 0, 0], s: [1, 0.75, 1], c: 0xffffff }, 24, 7);
  g.box(3.6, 2.4, 1.9, { p: [0, 3.8, -0.6], c: 0xe8edf5, c2: 0xffffff }, 0.28, 3); g.box(4.0, 0.36, 2.2, { p: [0, 5.05, -0.6], c: 0xd63a35 }, 0.14); bossFace(g, 4.05, 0.4, 0.86, { brow: 0x18305c, mouthW: 1 });
  g.torus(0.42, 0.11, { p: [0, 1.85, 1.35], c: 0xffc524 }, 14, 7); g.cyl(0.1, 0.1, 1.0, { p: [0, 1.2, 1.4], c: 0xffc524 }, 8); g.torus(0.45, 0.11, { p: [0, 1.15, 1.4], r: [0, 0, R], c: 0xffc524 }, 12, 7, R);
  for (const s of [-1, 1]) { g.cyl(0.36, 0.42, 1.4, { p: [s * 0.95, 5.8, -0.9], c: 0xd63a35 }, 12); g.cyl(0.38, 0.38, 0.3, { p: [s * 0.95, 6.1, -0.9], c: 0xffffff }, 12); g.flame(0.46, 1.8, { p: [s * 0.95, 6.35, -0.9], c: 0xffd83a, c2: 0xff3c1e }, 9);
    g.box(1.1, 0.8, 1.0, { p: [s * 2.35, 3.05, -0.8], c: s > 0 ? 0xff9a2a : 0x35b99a }, 0.06); g.box(1.0, 0.75, 0.95, { p: [s * 2.35, 3.84, -0.8], c: s > 0 ? 0x35b99a : 0xf2c12e }, 0.06); g.flame(0.32, 1.3, { p: [s * 2.35, 4.15, -0.7], c: 0xffc52e, c2: 0xff3c1e }, 8); g.cyl(0.26, 0.26, 0.1, { p: [s * 1.7, 1.9, 0.92], r: [R / 2, 0, s * 0.3], c: 0xffc524 }, 12); g.cyl(0.18, 0.18, 0.12, { p: [s * 1.7, 1.9, 0.95], r: [R / 2, 0, s * 0.3], c: 0xff9a1c, glow: 0.9 }, 12); }
  hair(g, 5.2, 2.0, 4, 1.5, FIRE, 0.1); for (let i = 0; i < 9; i++) { const a = R * (i / 8); g.ball(0.42, { p: [Math.cos(a) * 2.2, 0.16, Math.sin(a) * 1.3 - 0.2], s: [1.3, 0.65, 1], c: 0xd9f6ff, c2: 0xffffff }, 8, 6); }
  return g.build();
}
export function bossSneeuw() {
  const g = new Geo(); const lo = 0xb9d9f5, hi = 0xffffff;
  g.ball(2.1, { p: [0, 1.55, 0], s: [1.1, 0.92, 0.95], c: lo, c2: hi }, 22, 16); g.ball(1.55, { p: [0, 3.75, 0], s: [1.08, 0.95, 0.95], c: lo, c2: hi }, 20, 14);
  g.torus(1.3, 0.32, { p: [0, 2.75, 0], r: [R / 2, 0, 0], s: [1.05, 0.95, 1], c: 0xe23b4a }, 22, 8); g.box(0.6, 1.5, 0.3, { p: [0.85, 2.15, 1.75], r: [-0.25, 0, -0.18], c: 0xe23b4a, c2: 0xff6a6a }, 0.12); g.box(0.62, 0.2, 0.32, { p: [0.8, 1.72, 1.85], r: [-0.25, 0, -0.18], c: 0xffffff }, 0.08);
  bossFace(g, 4.15, 1.28, 0.84, { brow: 0x2a2f4c, iris: 0xff5a1c, eyeC: 0xfff0b0 }); g.cone(0.24, 1.35, { p: [0, 3.78, 2.0], r: [R / 2 - 0.1, 0, 0], c: 0xff9a3a, c2: 0xff6a18 }, 10);
  for (let i = 0; i < 3; i++) g.ball(0.18, { p: [0, 1.0 + i * 0.55, 1.93 - Math.abs(i - 1) * 0.1], c: 0x2a2f4c }, 9, 7);
  g.cyl(1.25, 1.25, 0.18, { p: [0, 5.05, -0.1], r: [0.06, 0, 0.08], c: 0x31365c }, 20); g.cyl(0.85, 0.8, 1.05, { p: [-0.05, 5.6, -0.12], r: [0.06, 0, 0.08], c: 0x31365c, c2: 0x4a5188 }, 18); g.cyl(0.86, 0.86, 0.24, { p: [0, 5.26, -0.1], r: [0.06, 0, 0.08], c: 0xe23b4a }, 18); for (const [x, h] of [[-0.45, 1.5], [0, 2.1], [0.45, 1.6]]) g.flame(0.42, h, { p: [x, 6.0, -0.1], c: 0xffd83a, c2: 0xff3c1e }, 9);
  for (const s of [-1, 1]) { g.caps(0.13, 1.5, { p: [s * 2.35, 3.35, 0.2], r: [0.2, 0, -s * 0.95], c: 0x7a4a2a }, 7); g.caps(0.08, 0.45, { p: [s * 3.05, 4.0, 0.3], r: [0, 0, s * 0.15], c: 0x7a4a2a }, 6); g.flame(0.45, 1.35, { p: [s * 3.15, 3.85, 0.35], c: 0xffd83a, c2: 0xff3c1e }, 9); }
  for (let i = 0; i < 10; i++) { const a = R * (i / 9); g.flame(0.36, 0.9 + (i % 3) * 0.25, { p: [Math.cos(a) * 2.35, 0, Math.sin(a) * 1.7], c: 0xffc52e, c2: 0xff3c1e }, 7); }
  return g.build();
}
export function bossBoom() {
  const g = new Geo(); const b1 = 0x7a4430, b2 = 0xc98350;
  g.cyl(1.45, 2.05, 4.6, { p: [0, 2.3, 0], s: [1, 1, 0.85], c: b1, c2: b2 }, 14); for (let i = 0; i < 9; i++) { const a = (i / 9) * R * 2; g.caps(0.16, 3.4, { p: [Math.cos(a) * 1.66, 2.3, Math.sin(a) * 1.42], r: [Math.sin(a) * -0.13, 0, Math.cos(a) * 0.13], c: 0x5e3222 }, 5); }
  for (let i = 0; i < 7; i++) { const a = R * (i / 6); g.caps(0.36, 1.2, { p: [Math.cos(a) * 2.2, 0.2, Math.sin(a) * 1.5], r: [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25], c: b1 }, 7); }
  bossFace(g, 3.15, 1.28, 0.95, { iris: 0x2f7a1e, brow: 0x3a2015, eyeC: 0xffef9a });
  for (const s of [-1, 1]) { g.caps(0.34, 1.8, { p: [s * 2.25, 3.9, 0], r: [0, 0, -s * 0.95], c: b1, c2: b2 }, 8); g.caps(0.2, 0.9, { p: [s * 3.15, 4.75, 0.1], r: [0, 0, -s * 0.15], c: b2 }, 7); g.caps(0.17, 0.7, { p: [s * 3.35, 4.25, 0.2], r: [0, 0, -s * 1.4], c: b2 }, 7); g.flame(0.55, 1.7, { p: [s * 3.3, 4.9, 0.1], c: 0xffd83a, c2: 0xff3c1e }, 9); g.flame(0.32, 0.9, { p: [s * 3.75, 4.3, 0.2], c: 0xffc52e, c2: 0xff3c1e }, 7); }
  for (const [x, y, z, r] of [[0, 5.4, -0.3, 1.5], [-1.4, 5.0, -0.2, 1.1], [1.4, 5.0, -0.2, 1.1], [-0.75, 6.3, -0.4, 1.0], [0.8, 6.2, -0.4, 1.0]]) g.ball(r, { p: [x, y, z], s: [1, 0.85, 0.85], c: 0xd8420f, c2: 0xffb02a, glow: 0.45 }, 12, 9);
  hair(g, 5.6, 4.2, 8, 2.8); g.cyl(0.3, 0.36, 0.12, { p: [0.95, 1.05, 1.42], r: [R / 2, 0, 0], c: 0xc98a55 }, 12); return g.build();
}
export function bossFabriek() {
  const g = new Geo(); const st = 0x4d5f96, st2 = 0x8297d6, ye = 0xffc524;
  g.box(5.0, 3.6, 2.6, { p: [0, 2.1, 0], c: st, c2: st2 }, 0.45, 3); g.box(5.3, 0.5, 2.9, { p: [0, 0.35, 0], c: 0x2a335e }, 0.18); for (let i = 0; i < 7; i++) g.box(0.36, 0.42, 0.06, { p: [-2.1 + i * 0.7, 0.35, 1.45], r: [0, 0, 0.5], c: ye, glow: 0.3 }, 0.04, 1);
  g.cyl(1.5, 1.7, 1.1, { p: [0, 4.3, -0.1], c: st2, c2: 0xa9b9ec }, 18); g.torus(1.55, 0.13, { p: [0, 4.05, -0.1], r: [R / 2, 0, 0], c: ye }, 22, 7);
  bossFace(g, 2.95, 1.34, 0.95, { iris: 0x0a4cff, eyeC: 0xbff6ff, brow: 0x1f2850, teeth: false }); for (let i = 0; i < 6; i++) g.cyl(0.055, 0.055, 0.62, { p: [-0.62 + i * 0.25, 1.95, 1.52], c: 0xb9c6ee }, 6);
  for (const s of [-1, 1]) { g.cyl(0.5, 0.66, 3.2, { p: [s * 1.75, 5.2, -0.6], c: 0xc8505a, c2: 0xe9808a }, 14); for (const y of [5.3, 6.2]) g.cyl(0.58, 0.61, 0.32, { p: [s * 1.75, y, -0.6], c: 0xffffff }, 14); g.flame(0.62, 2.2, { p: [s * 1.75, 6.7, -0.6], c: 0xffd83a, c2: 0xff3c1e }, 10);
    g.tube([[s * 2.4, 3.2, 0.2], [s * 3.4, 3.3, 0.4], [s * 3.5, 2.1, 0.8], [s * 3.2, 1.6, 1.2]], 0.26, { c: 0x6f83c4 }, 14, 8); g.cyl(0.4, 0.3, 0.4, { p: [s * 3.18, 1.5, 1.25], r: [0.3, 0, 0], c: ye }, 12); g.flame(0.32, 1.0, { p: [s * 3.18, 1.35, 1.3], r: [R - 0.5, 0, 0], c: BLUE[0], c2: BLUE[2], glow: 0.95 }, 8); g.cyl(0.26, 0.26, 0.08, { p: [s * 2.05, 1.5, 1.32], r: [R / 2, 0, 0], c: 0x41f0c0, glow: 0.9 }, 12); }
  for (const [x, h] of [[-0.55, 1.5], [0, 2.3], [0.55, 1.6]]) g.flame(0.5, h, { p: [x, 4.75, -0.1], c: BLUE[0], c2: BLUE[2], glow: 0.95 }, 9); return g.build();
}
export function miniBaas(world: number) {
  const pals: Pal[] = [[0xffc52e, 0xff7416, 0xe8261a], [0xffb02e, 0xe85a2a, 0x7a2a9a], [0xeafcff, 0xff9a4a, 0xf0452a], [0xffd83a, 0xff6a16, 0xa81a1a], [0xd6fbff, 0x5a9aff, 0x6a3aff]];
  const g = new Geo(); flameBody(g, 1.65, 3.9, pals[world - 1], 8); bossFace(g, 1.95, 1.36, 0.86, { brow: world === 5 ? 0x1f2850 : 0x7a1208, iris: world === 5 ? 0x0a4cff : 0xb0180c });
  for (const s of [-1, 1]) { g.flame(0.5, 1.7, { p: [s * 1.65, 1.2, 0.3], r: [0.3, 0, -s * 0.8], c: pals[world - 1][1], c2: pals[world - 1][2] }, 9); g.ball(0.42, { p: [s * 0.8, 0.2, 0.6], s: [1.1, 0.7, 1.4], c: pals[world - 1][1], glow: 0.5 }, 9, 7); }
  // kroon
  g.cyl(0.78, 0.68, 0.36, { p: [0, 3.35, 0.35], r: [0.12, 0, 0], c: 0xffc21f, c2: 0xffe26a, glow: 0.25 }, 14); for (let i = 0; i < 7; i++) { const a = (i / 7) * R * 2; g.cone(0.17, 0.48, { p: [Math.cos(a) * 0.68, 3.7, 0.35 + Math.sin(a) * 0.68], c: 0xffc21f, c2: 0xfff0a0, glow: 0.3 }, 5); g.ball(0.09, { p: [Math.cos(a) * 0.68, 3.97, 0.35 + Math.sin(a) * 0.68], c: 0xff4a6a, glow: 0.5 }, 6, 5); }
  return g.build();
}
export function finish() { const g = new Geo(); for (const s of [-1, 1]) { g.cyl(0.24, 0.28, 4.2, { p: [s * 3.75, 2.1, 0], c: 0xe2303a, c2: 0xff5a4e }, 12); g.ball(0.4, { p: [s * 3.75, 4.35, 0], c: 0xffd23a, glow: 0.3 }, 12, 9); for (const y of [0.7, 1.7, 2.7]) g.cyl(0.29, 0.29, 0.34, { p: [s * 3.75, y, 0], c: 0xffffff }, 12); } g.box(7.3, 1.05, 0.3, { p: [0, 3.75, 0], c: 0xe2303a }, 0.14); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) g.cube(0.42, 0.34, 0.34, { p: [-3.15 + i * 0.42, 3.58 + j * 0.34, 0.02], c: (i + j) % 2 ? 0xffffff : 0x232a52 }); return g.build(); }
/** Witte poortlijst; krijgt zijn kleur via het materiaal. */
export function gateFrame() { const g = new Geo(); for (const s of [-1, 1]) { g.cyl(0.11, 0.13, 2.6, { p: [s * 1.52, 1.3, 0], c: 0xffffff }, 10); g.ball(0.17, { p: [s * 1.52, 2.62, 0], c: 0xffffff }, 10, 8); g.cyl(0.2, 0.24, 0.16, { p: [s * 1.52, 0.08, 0], c: 0xdddddd }, 10); } g.caps(0.12, 2.9, { p: [0, 2.5, 0], r: [0, 0, R / 2], c: 0xffffff }, 9); return g.build(); }
/** Eenvoudige vorm die alleen de schaduw van een ploeglid werpt. */
export function crewShadow() { return new Geo().caps(0.25, 0.45, { p: [0, 0.48, 0.03], c: 0 }, 7).ball(0.27, { p: [0, 1.05, 0], c: 0 }, 7, 5).cyl(0.06, 0.06, 0.4, { p: [0, 0.6, -0.42], r: [R / 2, 0, 0], c: 0 }, 5).build(); }
