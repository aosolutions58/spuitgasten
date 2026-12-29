/** Al het geluid wordt ter plekke gemaakt met Web Audio; er zijn geen geluidsbestanden. */
let ctx: AudioContext | null = null, master: GainNode, music: GainNode, sfx: GainNode, waterG: GainNode, hissG: GainNode, noise: AudioBuffer;
let muted = false, playing = false, step = 0, next = 0, world = 1, intense = 0, timer = 0;
const f = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
function init() {
  if (ctx) return; const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return;
  ctx = new C(); const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(comp);
  music = ctx.createGain(); music.gain.value = 0.34; music.connect(master); sfx = ctx.createGain(); sfx.gain.value = 0.75; sfx.connect(master);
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
/* Vrolijk loopje: akkoorden, bas, melodie en licht slagwerk, per wereld een andere toonsoort en tempo */
const CH = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], ALT = [[0, 4, 7], [5, 9, 12], [2, 5, 9], [7, 11, 14]];
const MEL = [12, -1, 16, 19, -1, 16, 12, -1, 14, -1, 19, 23, -1, 19, 14, -1, 16, -1, 21, 24, -1, 21, 16, -1, 17, 16, 14, -1, 12, -1, 14, -1], MEL2 = [19, -1, -1, 16, 19, -1, 24, -1, 21, -1, 17, -1, 21, -1, 24, -1, 17, -1, -1, 14, 17, -1, 21, -1, 23, -1, 21, -1, 19, -1, 14, 16];
const KEY = [60, 62, 65, 57, 58], BPM = [124, 128, 120, 134, 130];
function schedule() {
  if (!ctx || !playing || ctx.state !== 'running') return; const spb = 60 / (BPM[world - 1] + intense * 14) / 2; if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.25) {
    const s = step % 64, bar = Math.floor(s / 8) % 4, second = s >= 32, ch = (second ? ALT : CH)[bar], k = KEY[world - 1], e = s % 8;
    if (e % 2 === 0) tone(f(k - 24 + ch[0] + (e === 6 ? 7 : 0)), next, spb * 1.5, 0.5, 'triangle', undefined, music);
    if (e % 2 === 1) for (const n of ch) tone(f(k + n), next, spb * 0.55, 0.1, 'square', undefined, music);
    const m = (second ? MEL2 : MEL)[s % 32]; if (m >= 0) { tone(f(k + m), next, spb * 1.6, 0.26, 'triangle', undefined, music); tone(f(k + m + 12), next, spb * 0.5, 0.07, 'sine', undefined, music); }
    if (e === 0 || e === 4 || (intense && e === 3)) tone(130, next, 0.13, 0.62, 'sine', 42, music); if (e === 2 || e === 6) burst(next, 0.11, 0.24, 1800, 'highpass', undefined, music); burst(next, 0.035, e % 2 ? 0.07 : 0.12, 7000, 'highpass', undefined, music);
    next += spb; step++;
  }
}
let lastHit = 0;
const now = () => ctx!.currentTime; const ok = () => !!ctx && !muted && ctx.state === 'running';
export const audio = {
  unlock() { init(); if (ctx && ctx.state !== 'running' && !document.hidden) void ctx.resume(); },
  setMuted(m: boolean) { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.02); },
  suspend() { if (ctx?.state === 'running') void ctx.suspend(); }, resume() { if (ctx && ctx.state !== 'running') void ctx.resume(); },
  music(on: boolean, w = world, hard = false) { world = w; intense = hard ? 1 : 0; if (on && !playing) { playing = true; step = 0; next = 0; clearInterval(timer); timer = window.setInterval(schedule, 60); } if (!on) { playing = false; clearInterval(timer); } },
  duck(v: number) { if (ctx) music.gain.setTargetAtTime(0.34 * v, ctx.currentTime, 0.15); },
  water(level: number, hiss: number) { if (!ctx) return; waterG.gain.setTargetAtTime(level * 0.11, ctx.currentTime, 0.06); hissG.gain.setTargetAtTime(hiss * 0.045, ctx.currentTime, 0.05); },
  click() { if (ok()) { tone(520, now(), 0.07, 0.3, 'triangle', 760); } },
  good(up = 0) { if (!ok()) return; const t = now(); [0, 4, 7, 12].forEach((n, i) => tone(f(72 + up + n), t + i * 0.055, 0.22, 0.3, 'triangle')); tone(f(96 + up), t + 0.2, 0.25, 0.08, 'sine'); },
  bad() { if (!ok()) return; const t = now(); tone(260, t, 0.22, 0.3, 'sawtooth', 130); tone(196, t + 0.13, 0.32, 0.3, 'sawtooth', 82); },
  hit() { if (!ok() || now() - lastHit < 0.055) return; lastHit = now(); burst(now(), 0.05, 0.1, 2600, 'bandpass', 1200); },
  gateUp() { if (!ok() || now() - lastHit < 0.05) return; lastHit = now(); tone(880 + Math.random() * 160, now(), 0.05, 0.09, 'sine', 1300); },
  sizzle(big = false) { if (!ok()) return; const t = now(); burst(t, big ? 0.7 : 0.26, big ? 0.4 : 0.2, big ? 3200 : 5200, 'bandpass', 900); tone(big ? 300 : 620, t, big ? 0.3 : 0.1, 0.13, 'sine', big ? 70 : 220); },
  hurt() { if (!ok()) return; const t = now(); tone(420, t, 0.13, 0.24, 'square', 170); burst(t, 0.1, 0.2, 900); },
  crack() { if (!ok()) return; const t = now(); for (let i = 0; i < 4; i++) burst(t + i * 0.035, 0.09, 0.42, 1400 - i * 200, 'bandpass'); },
  boom(v = 1) { if (!ok()) return; const t = now(); burst(t, 0.55, 0.65 * v, 900, 'lowpass', 70); tone(120, t, 0.4, 0.6 * v, 'sine', 32); },
  warn() { if (ok()) { tone(740, now(), 0.08, 0.1, 'square'); tone(740, now() + 0.13, 0.08, 0.1, 'square'); } },
  roar() { if (!ok()) return; const t = now(); tone(92, t, 0.95, 0.5, 'sawtooth', 48); tone(139, t + 0.05, 0.85, 0.28, 'square', 60); burst(t, 0.95, 0.42, 500, 'lowpass', 130); },
  pickup() { if (!ok()) return; const t = now(); [0, 7, 12, 19].forEach((n, i) => tone(f(67 + n), t + i * 0.06, 0.16, 0.22, 'square')); },
  coin(i = 0) { if (ok()) { tone(f(88 + Math.min(12, i)), now(), 0.07, 0.16, 'square'); tone(f(93 + Math.min(12, i)), now() + 0.05, 0.16, 0.14, 'square'); } },
  star(i: number) { if (ok()) { [0, 4, 7].forEach((n) => tone(f(72 + i * 4 + n), now(), 0.4, 0.2, 'triangle')); } },
  upgrade() { if (!ok()) return; const t = now(); [0, 5, 9, 12, 17].forEach((n, i) => tone(f(69 + n), t + i * 0.045, 0.18, 0.22, 'triangle')); },
  win() { if (!ok()) return; const t = now(); [[0, 0], [0.13, 4], [0.26, 7], [0.39, 12], [0.58, 9], [0.72, 12], [0.86, 16]].forEach(([d, n]) => { tone(f(67 + n), t + d, 0.34, 0.3, 'triangle'); tone(f(55 + n), t + d, 0.3, 0.16, 'square'); }); },
  lose() { if (!ok()) return; const t = now(); [7, 5, 3, 0].forEach((n, i) => tone(f(60 + n), t + i * 0.17, 0.3, 0.28, 'triangle', f(59 + n))); },
};
