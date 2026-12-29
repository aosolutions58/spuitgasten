/** Geluidseffecten worden ter plekke gemaakt met Web Audio; de muziek komt uit public/muziek (gemaakt door tools/muziek.py). */
let ctx: AudioContext | null = null, master: GainNode, music: GainNode, sfx: GainNode, waterG: GainNode, hissG: GainNode, noise: AudioBuffer;
let muted = false, nummer: Nummer | null = null, zwaar = false;
const f = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
function init() {
  if (ctx) return; const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return;
  ctx = new C(); const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(comp);
  music = ctx.createGain(); music.gain.value = VOL; music.connect(master); sfx = ctx.createGain(); sfx.gain.value = 0.75; sfx.connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type: BiquadFilterType, fr: number, q: number) => { const s = ctx!.createBufferSource(); s.buffer = noise; s.loop = true; const b = ctx!.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; const g = ctx!.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(sfx); s.start(); return g; };
  waterG = loop('bandpass', 1500, 0.6); hissG = loop('highpass', 4200, 0.4);
}
function tone(freq: number, t0: number, dur: number, vol: number, type: OscillatorType = 'triangle', to?: number, out: AudioNode = sfx) {
  if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g).connect(out); o.start(t0); o.stop(t0 + dur + 0.03);
}
function burst(t0: number, dur: number, vol: number, fr: number, type: BiquadFilterType = 'lowpass', to?: number, out: AudioNode = sfx) {
  if (!ctx) return; const s = ctx.createBufferSource(); s.buffer = noise; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(fr, t0); if (to) b.frequency.exponentialRampToValueAtTime(to, t0 + dur); const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); s.connect(b).connect(g).connect(out); s.start(t0, Math.random()); s.stop(t0 + dur + 0.02);
}
/** Zaagtoon door een dichtlopend filter: warmer en steviger dan kale tonen. */
function synth(freq: number, t0: number, dur: number, vol: number, cut: number, type: OscillatorType = 'sawtooth', out: AudioNode = music, wide = 7) {
  if (!ctx) return; const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'lowpass'; b.Q.value = 3; b.frequency.setValueAtTime(cut, t0); b.frequency.exponentialRampToValueAtTime(Math.max(90, cut * 0.28), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.008); g.gain.setValueAtTime(vol, t0 + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); b.connect(g).connect(out);
  for (const d of wide ? [-wide, wide] : [0]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = d; o.connect(b); o.start(t0); o.stop(t0 + dur + 0.02); }
}
/* Muziek: eigen nummers uit tools/muziek.py. Elk bestand heeft MARGE seconden extra voor en na de lus. */
const MARGE = 0.25, VOL = 0.42, lus = (bpm: number, maten: number) => (maten * 240) / bpm;
const LUS = { start: lus(92, 8), straat: lus(122, 16), nacht: lus(146, 16), turbo: lus(134, 16) };
export type Nummer = keyof typeof LUS;
/** Per wereld twee nummers die bij de sfeer passen, om en om; grote bazen (elk tiende level) krijgen altijd het felste. */
const SFEER: [Nummer, Nummer][] = [['straat', 'turbo'], ['nacht', 'straat'], ['turbo', 'nacht'], ['straat', 'turbo'], ['nacht', 'turbo']];
export const nummerVan = (level: number, wereld: number): Nummer => (level % 10 === 0 ? 'turbo' : SFEER[(wereld - 1) % 5][(level - 1) % 2]);
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let want = '', nu: { key: string; name: Nummer; src: AudioBufferSourceNode; g: GainNode; t0: number } | null = null;
function laad(key: string) {
  let p = buffers.get(key);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}muziek/${key}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(key)))).then((d) => new Promise<AudioBuffer>((ja, nee) => { void ctx!.decodeAudioData(d, ja, nee)?.catch?.(nee); })).catch(() => { buffers.delete(key); return null; });
    buffers.set(key, p);
  }
  return p;
}
function stil(T: number) { if (!ctx || !nu) return; const { src, g } = nu, t = ctx.currentTime; nu = null; g.gain.setTargetAtTime(0, t, T / 3); src.stop(t + T * 1.5); }
async function speel(name: Nummer, hard: boolean) {
  const key = name + (hard ? '-baas' : ''); want = key; if (!ctx || nu?.key === key) return;
  const buf = await laad(key); if (!buf || !ctx || want !== key || nu?.key === key) return;
  // Zelfde nummer, zwaardere versie: precies op dezelfde plek verder
  const L = LUS[name], t = ctx.currentTime + 0.02, at = nu?.name === name ? (((t - nu.t0) % L) + L) % L : 0, T = nu ? (nu.name === name ? 0.25 : 0.5) : 0.05; stil(T);
  const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; src.loop = true; src.loopStart = MARGE; src.loopEnd = MARGE + L; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + T);
  src.connect(g).connect(music); src.start(t, MARGE + at); nu = { key, name, src, g, t0: t - at };
}
let lastHit = 0;
const now = () => ctx!.currentTime; const ok = () => !!ctx && !muted && ctx.state === 'running';
export const audio = {
  unlock() { const eerst = !ctx; init(); if (eerst && ctx && nummer) void speel(nummer, zwaar); if (ctx && ctx.state !== 'running' && !document.hidden) void ctx.resume(); },
  setMuted(m: boolean) { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.02); },
  suspend() { if (ctx?.state === 'running') void ctx.suspend(); }, resume() { if (ctx && ctx.state !== 'running') void ctx.resume(); },
  /** Speelt een nummer; hard = de zwaardere versie voor een baas. null = stoppen. */
  music(name: Nummer | null, hard = false) { nummer = name; zwaar = hard; if (name) void speel(name, hard); else { want = ''; stil(0.4); } },
  /** Zet nummers vast klaar en ruimt andere op, want uitgepakte muziek kost veel geheugen. */
  prepare(...keys: string[]) { if (!ctx) return; for (const k of buffers.keys()) if (!keys.includes(k)) buffers.delete(k); for (const k of keys) void laad(k); },
  duck(v: number) { if (ctx) music.gain.setTargetAtTime(VOL * v, ctx.currentTime, 0.15); },
  water(level: number, hiss: number) { if (!ctx) return; waterG.gain.setTargetAtTime(level * 0.11, ctx.currentTime, 0.06); hissG.gain.setTargetAtTime(hiss * 0.045, ctx.currentTime, 0.05); },
  click() { if (ok()) { tone(520, now(), 0.07, 0.3, 'triangle', 760); } },
  good(up = 0) { if (!ok()) return; const t = now(), r = 57 + Math.min(7, up); [0, 7, 12].forEach((n, i) => synth(f(r + n), t + i * 0.03, 0.34, 0.2, 2600, 'sawtooth', sfx)); tone(110, t, 0.16, 0.35, 'sine', 55); burst(t, 0.18, 0.12, 4000, 'highpass'); },
  bad() { if (!ok()) return; const t = now(); tone(260, t, 0.22, 0.3, 'sawtooth', 130); tone(196, t + 0.13, 0.32, 0.3, 'sawtooth', 82); },
  hit() { if (!ok() || now() - lastHit < 0.055) return; lastHit = now(); burst(now(), 0.05, 0.1, 2600, 'bandpass', 1200); },
  gateUp() { if (!ok() || now() - lastHit < 0.06) return; lastHit = now(); tone(420 + Math.random() * 60, now(), 0.04, 0.07, 'triangle', 620); },
  sizzle(big = false) { if (!ok()) return; const t = now(); burst(t, big ? 0.7 : 0.26, big ? 0.4 : 0.2, big ? 3200 : 5200, 'bandpass', 900); tone(big ? 300 : 620, t, big ? 0.3 : 0.1, 0.13, 'sine', big ? 70 : 220); },
  hurt() { if (!ok()) return; const t = now(); tone(420, t, 0.13, 0.24, 'square', 170); burst(t, 0.1, 0.2, 900); },
  crack() { if (!ok()) return; const t = now(); for (let i = 0; i < 4; i++) burst(t + i * 0.035, 0.09, 0.42, 1400 - i * 200, 'bandpass'); },
  boom(v = 1) { if (!ok()) return; const t = now(); burst(t, 0.55, 0.65 * v, 900, 'lowpass', 70); tone(120, t, 0.4, 0.6 * v, 'sine', 32); },
  warn() { if (ok()) { tone(740, now(), 0.08, 0.1, 'square'); tone(740, now() + 0.13, 0.08, 0.1, 'square'); } },
  roar() { if (!ok()) return; const t = now(); tone(92, t, 0.95, 0.5, 'sawtooth', 48); tone(139, t + 0.05, 0.85, 0.28, 'square', 60); burst(t, 0.95, 0.42, 500, 'lowpass', 130); },
  pickup() { if (!ok()) return; const t = now(); [0, 7, 12].forEach((n, i) => synth(f(60 + n), t + i * 0.07, 0.3, 0.2, 3200, 'sawtooth', sfx)); burst(t, 0.3, 0.14, 1200, 'bandpass', 6000); },
  coin(i = 0) { if (ok()) { const n = 76 + Math.min(12, i); tone(f(n), now(), 0.06, 0.14, 'triangle'); tone(f(n + 7), now() + 0.04, 0.13, 0.12, 'triangle'); } },
  star(i: number) { if (ok()) { const t = now(); [0, 7, 12].forEach((n) => synth(f(57 + i * 3 + n), t, 0.5, 0.15, 3000, 'sawtooth', sfx)); tone(100, t, 0.2, 0.4, 'sine', 45); } },
  upgrade() { if (!ok()) return; const t = now(); synth(f(52), t, 0.3, 0.24, 2000, 'sawtooth', sfx); synth(f(59), t + 0.08, 0.4, 0.24, 3200, 'sawtooth', sfx); burst(t, 0.12, 0.2, 2400, 'bandpass', 5000); },
  win() { if (!ok()) return; const t = now(); for (const [d, n, l] of [[0, 0, 0.16], [0.16, 0, 0.16], [0.32, 3, 0.3], [0.62, 5, 0.3], [0.92, 7, 1.1]]) { for (const q of [0, 7, 12]) synth(f(50 + n + q), t + d, l + 0.12, 0.17, 3000, 'sawtooth', sfx); tone(120, t + d, 0.18, 0.4, 'sine', 45); } burst(t + 0.92, 0.9, 0.2, 5000, 'highpass'); },
  lose() { if (!ok()) return; const t = now(); [0, -2, -5].forEach((n, i) => synth(f(50 + n), t + i * 0.2, i === 2 ? 0.8 : 0.24, 0.26, 1400, 'sawtooth', sfx)); tone(90, t + 0.4, 0.5, 0.5, 'sine', 35); },
};
