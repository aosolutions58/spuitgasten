/** Al het geluid wordt ter plekke gemaakt met Web Audio; er zijn geen geluidsbestanden. */
let ctx: AudioContext | null = null, master: GainNode, music: GainNode, sfx: GainNode, waterG: GainNode, hissG: GainNode, noise: AudioBuffer;
let muted = false, playing = false, step = 0, next = 0, world = 1, intense = 0, timer = 0, calm = false;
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
/** Zaagtoon door een dichtlopend filter: warmer en steviger dan kale tonen. */
function synth(freq: number, t0: number, dur: number, vol: number, cut: number, type: OscillatorType = 'sawtooth', out: AudioNode = music, wide = 7) {
  if (!ctx) return; const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'lowpass'; b.Q.value = 3; b.frequency.setValueAtTime(cut, t0); b.frequency.exponentialRampToValueAtTime(Math.max(90, cut * 0.28), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.008); g.gain.setValueAtTime(vol, t0 + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); b.connect(g).connect(out);
  for (const d of wide ? [-wide, wide] : [0]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = d; o.connect(b); o.start(t0); o.stop(t0 + dur + 0.02); }
}
/* Stoere actiemuziek in mineur: stuwende bas, strakke drums, kort gitaarachtig akkoord en af en toe een thema.
   Bouwt op tijdens het level; bij een baas sneller en voller, op het startscherm alleen bas en akkoorden. */
const PROG = [[0, -4, 3, -2], [0, 0, -4, -2], [0, 3, -2, -4], [0, -2, -4, -5], [0, -4, -2, 1]], KEY = [45, 43, 47, 42, 40], BPM = [132, 134, 130, 138, 136];
const BAS = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1], RIF = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0];
const THEMA = [12, , , , , , 15, , 14, , , 10, , , , , 12, , , , , , 7, , 10, , , , , , , ,];
function schedule() {
  if (!ctx || !playing || ctx.state !== 'running') return; const spb = 60 / ((BPM[world - 1] ?? 132) + intense * 12) / 4; if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.25) {
    const e = step % 16, bar = Math.floor(step / 16), root = KEY[world - 1] + PROG[world - 1][bar % 4], t = next, vol = calm ? 0 : 1, vol8 = bar % 8 === 7 && e >= 12, open = 500 + 260 * (bar % 4) + intense * 500;
    if (calm ? e % 4 === 0 : BAS[e]) synth(f(root - 12 + (!calm && e === 11 ? 12 : 0)), t, spb * (calm ? 3.4 : 0.95), 0.34, open, 'sawtooth', music, 0);
    if (calm ? e === 0 : RIF[e] && bar % 8 > 1) for (const n of [0, 7, 12]) synth(f(root + 12 + n), t, spb * (calm ? 15 : 1.5), calm ? 0.055 : 0.075, calm ? 700 : 1500 + open);
    if (vol) {
      if (e % 4 === 0 || (intense && e === 14)) { tone(150, t, 0.16, 0.8, 'sine', 40, music); burst(t, 0.02, 0.18, 3000, 'highpass', undefined, music); }
      if (e === 4 || e === 12 || vol8) { burst(t, 0.15, vol8 ? 0.22 : 0.34, 1500, 'bandpass', 900, music); tone(190, t, 0.09, 0.22, 'triangle', 120, music); }
      burst(t, e % 4 === 2 ? 0.09 : 0.03, e % 4 === 2 ? 0.13 : 0.06, 8000, 'highpass', undefined, music);
      const m = THEMA[step % 32]; if (m !== undefined && (intense || bar % 8 > 3)) synth(f(KEY[world - 1] + 12 + m), t, spb * 5, 0.13, 2400, 'sawtooth', music, 9);
    }
    next += spb; step++;
  }
}
let lastHit = 0;
const now = () => ctx!.currentTime; const ok = () => !!ctx && !muted && ctx.state === 'running';
export const audio = {
  unlock() { init(); if (ctx && ctx.state !== 'running' && !document.hidden) void ctx.resume(); },
  setMuted(m: boolean) { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.02); },
  suspend() { if (ctx?.state === 'running') void ctx.suspend(); }, resume() { if (ctx && ctx.state !== 'running') void ctx.resume(); },
  music(on: boolean, w = world, hard = false, rustig = false) { world = w; if (calm !== rustig) step = 0; calm = rustig; intense = hard ? 1 : 0; if (on && !playing) { playing = true; step = 0; next = 0; clearInterval(timer); timer = window.setInterval(schedule, 60); } if (!on) { playing = false; clearInterval(timer); } },
  duck(v: number) { if (ctx) music.gain.setTargetAtTime(0.34 * v, ctx.currentTime, 0.15); },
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
