/** Hartjes, met dezelfde regels als Festival Jam: je verliest er alleen een als je een level niet haalt of halverwege stopt. */
import { CFG } from '../config';

export interface Hearts { lives: number; lifeFrom: number } // lifeFrom = sinds wanneer (ms) het volgende hartje onderweg is
const H = CFG.hearts, WAIT = H.minutes * 60_000;

export function refresh(h: Hearts, now: number) {
  h.lives = Math.max(0, Math.min(H.max, Math.floor(h.lives) || 0));
  // klok van de telefoon teruggezet? dan begint het wachten gewoon opnieuw
  h.lifeFrom = Math.min(Number.isFinite(h.lifeFrom) ? h.lifeFrom : now, now);
  while (h.lives < H.max && now - h.lifeFrom >= WAIT) { h.lives++; h.lifeFrom += WAIT; }
}
export function lose(h: Hearts, now: number) { refresh(h, now); if (!h.lives) return; if (h.lives === H.max) h.lifeFrom = now; h.lives--; }
export function gain(h: Hearts, n = 1) { h.lives = Math.min(H.max, h.lives + n); }
export const wait = (h: Hearts, now: number) => Math.max(0, h.lifeFrom + WAIT - now);
export const fillPrice = (h: Hearts, level: number) => (H.max - h.lives) * (H.price + H.perLevel * Math.min(50, level));
export const againPrice = (level: number) => CFG.again.price + CFG.again.perLevel * Math.min(50, level);
export const clock = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
