/** Verbindt invoer, simulatie, beeld, geluid en interface. */
import { CFG, upgradeCost, type UpgradeKind } from './config';
import data from './data/levels.json';
import { ads, type AdSpot } from './platform/ads';
import { app } from './platform/app';
import { audio, nummerVan } from './platform/audio';
import { haptics } from './platform/haptics';
import { purchases } from './platform/purchases';
import { storage } from './platform/storage';
import { View } from './render/view';
import * as hearts from './sim/hearts';
import { mercy, reward, starsFor, statsFor, type Upgrades } from './sim/economy';
import { endlessLevel, worldOf } from './sim/levels';
import { gateGood, Sim } from './sim/sim';
import type { LevelDef, SimEvent } from './sim/types';
import { UI } from './ui/ui';

const LEVELS = data as unknown as LevelDef[];
export const levelDef = (id: number): LevelDef => (id <= LEVELS.length ? LEVELS[id - 1] : endlessLevel(id));
export interface Save { coins: number; level: number; stars: Record<number, number>; up: Upgrades; muted: boolean; fails: number; seen: boolean; tier: number; lives: number; lifeFrom: number }
export type State = 'home' | 'map' | 'play' | 'pause' | 'won' | 'lost';

export class Game {
  save: Save; sim!: Sim; view: View; ui: UI; state: State = 'home'; level = 1;
  private acc = 0; private last = 0; private stop = 0; private slow = 0; private endT = 0; private result: { coins: number; stars: number } | null = null; private paid = false; private continued = false;
  private drag: { id: number; x: number; sx: number } | null = null; private frames: number[] = []; private qLock = false; private avg = 1 / 60; private debt = 0; private reduced = app.reducedMotion(); private good = 0;
  freeze = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.save = storage.load<Save>({  coins: 0, level: 1, stars: {}, up: { crew: 0, power: 0, rate: 0 }, muted: false, fails: 0, seen: false, tier: 2, lives: CFG.hearts.max, lifeFrom: 0 }); hearts.refresh(this.save, Date.now());
    this.view = new View(canvas); this.view.reduced = this.reduced; this.view.initLabels();
    const q = new URLSearchParams(location.search).get('q'); if (q !== null) { this.qLock = true; this.view.setQuality(+q); } else this.view.setQuality(this.save.tier ?? 2);
    this.ui = new UI(this); audio.setMuted(this.save.muted); void ads.init(); void purchases.init(); this.input();
    window.addEventListener('resize', () => this.view.resize(innerWidth, innerHeight));
    app.init({ onHide: () => { this.pause(); audio.suspend(); }, onShow: () => { this.last = performance.now(); audio.resume(); }, onBack: () => this.back() });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.pause(); }); 
  }
  start() { this.goHome(); this.last = performance.now(); const f = (n: number) => { requestAnimationFrame(f); if (!this.freeze) this.frame(n); }; requestAnimationFrame(f); }
  persist() { storage.save(this.save); }

  /** true = afgehandeld, false = app mag sluiten */
  back(): boolean { switch (this.state) { case 'map': this.goHome(); return true; case 'play': this.pause(); return true; case 'pause': this.resume(); return true; case 'won': case 'lost': this.goHome(); return true; default: return false; } }

  goHome() {
    // Het startscherm toont het echte begin van het volgende level, met je eigen ploeg.
    this.state = 'home'; const id = this.level = this.save.level, w = worldOf(id); this.result = null; this.slow = this.stop = this.endT = 0; this.drag = null;
    this.sim = new Sim(levelDef(id), statsFor(this.save.up), Math.floor(Math.random() * 1e4)); this.sim.prepare();
    this.view.reset(this.sim, 'home'); this.ui.show('home'); audio.duck(0.75); audio.music('start'); audio.water(0, 0);
  }
  openMap() { this.state = 'map'; this.ui.show('map'); }
  // --- hartjes ---
  hearts() { hearts.refresh(this.save, Date.now()); return this.save.lives; }
  heartWait() { return hearts.clock(hearts.wait(this.save, Date.now())); }
  heartPrice() { return hearts.fillPrice(this.save, this.save.level); }
  againPrice() { return hearts.againPrice(this.level); }
  /** Kost stoppen of opnieuw beginnen nu een hartje? */
  costs() { return this.state === 'pause' && !this.paid && this.sim.z > CFG.hearts.free; }
  private payHeart() { if (this.paid) return; this.paid = true; hearts.lose(this.save, Date.now()); this.persist(); }
  /** Weg uit een begonnen level. */
  leave() { if (this.costs()) this.payHeart(); }
  buyHearts(): boolean { this.hearts(); const c = this.heartPrice(); if (!c || this.save.coins < c) { audio.bad(); return false; } this.save.coins -= c; hearts.gain(this.save, CFG.hearts.max); this.persist(); audio.upgrade(); haptics.success(); return true; }
  /** Filmpje kijken; de beloning komt alleen als het helemaal bekeken is. */
  async film(spot: AdSpot): Promise<boolean> {
    if (!ads.available) return false; audio.duck(0); let seen = false; try { seen = await ads.showRewarded(spot); } catch { /* geen filmpje beschikbaar */ } audio.duck(0.75); if (!seen) return false;
    if (spot === 'hart') { this.hearts(); hearts.gain(this.save); audio.upgrade(); } else if (spot === 'dubbel' && this.result) { this.save.coins += this.result.coins; this.result = { ...this.result, coins: this.result.coins * 2 }; this.ui.result = this.result; audio.pickup(); } else if (spot === 'verder') this.goOn();
    this.persist(); return true;
  }
  canGoOn() { return this.state === 'lost' && !this.continued; }
  buyGoOn(): boolean { const c = this.againPrice(); if (!this.canGoOn() || this.save.coins < c) { audio.bad(); return false; } this.save.coins -= c; this.goOn(); return true; }
  /** Eén keer per poging verder waar je was; het hartje krijg je terug. */
  private goOn() {
    if (!this.canGoOn()) return; this.continued = true; if (this.paid) { hearts.gain(this.save); this.paid = false; } if (this.level === this.save.level && this.save.fails) this.save.fails--; this.persist();
    this.sim.revive(CFG.again.share); this.view.revive(this.sim); this.state = 'play'; this.result = null; this.endT = 0; this.acc = 0; this.last = performance.now(); this.drag = null; this.good = 0; this.ui.show('play'); audio.pickup(); audio.duck(1); audio.music(nummerVan(this.sim.level.id, this.sim.level.world), !!this.sim.boss); haptics.success();
  }
  private paidCoins = 0;

  play(id = this.save.level) {
    if (!this.hearts()) { if (this.state !== 'home') this.goHome(); this.ui.heartCard(); return; }
    const st = statsFor(this.save.up); if (id === this.save.level) st.power *= mercy(this.save.fails); const seamless = this.state === 'home' && id === this.level; this.level = id; const def = levelDef(id);
    if (seamless) { this.sim.setStats(st); this.view.begin(); }
    else { this.sim = new Sim(def, st, Math.floor(Math.random() * 1e4)); this.sim.prepare(); this.view.reset(this.sim, 'play'); }
    this.state = 'play'; this.frames = []; this.acc = 0; this.stop = this.slow = 0; this.result = null; this.good = 0; this.drag = null; this.paid = this.continued = false; this.paidCoins = 0;
    this.ui.show('play'); this.ui.hand(id === 1 && !this.save.seen); this.ui.banner(id, def); audio.duck(1); audio.prepare('start', nummerVan(id, def.world), nummerVan(id, def.world) + '-baas'); audio.music(nummerVan(id, def.world)); 
  }
  pause() { if (this.state !== 'play') return; this.state = 'pause'; this.drag = null; this.ui.show('pause'); audio.water(0, 0); audio.duck(0.35); }
  resume() { if (this.state !== 'pause') return; this.state = 'play'; this.ui.show('play'); audio.duck(1); this.last = performance.now(); this.acc = 0; }
  toggleMute() { this.save.muted = !this.save.muted; audio.setMuted(this.save.muted); audio.unlock(); this.persist(); }
  buy(k: UpgradeKind): boolean { const l = this.save.up[k], c = upgradeCost(k, l); if (l >= CFG.upgrades[k].max || this.save.coins < c) { audio.bad(); return false; } this.save.coins -= c; this.save.up[k]++; this.persist(); if (this.state === 'home') this.sim.setStats(statsFor(this.save.up)); audio.upgrade(); haptics.light(); return true; }

  private input() {
    const c = this.canvas; const width = () => this.view.worldWidth() / innerWidth;
    c.addEventListener('pointerdown', (e) => { audio.unlock(); if (this.state !== 'play') return; this.drag = { id: e.pointerId, x: e.clientX, sx: this.sim.x }; try { c.setPointerCapture(e.pointerId); } catch { /* kunstmatige invoer */ } });
    const move = (e: PointerEvent) => {
      const d = this.drag; if (!d || e.pointerId !== d.id || this.state !== 'play') return; let x = d.sx + (e.clientX - d.x) * width() * 1.25; const m = this.sim.maxX;
      // schuif het ankerpunt mee aan de rand, zodat terugsturen meteen reageert
      if (x > m) { d.sx -= x - m; x = m; } else if (x < -m) { d.sx += -m - x; x = -m; }
      this.sim.steer(x); if (!this.save.seen && Math.abs(e.clientX - d.x) > 24) { this.save.seen = true; this.persist(); this.ui.hand(false); }
    };
    c.addEventListener('pointermove', move); const up = (e: PointerEvent) => { if (this.drag?.id === e.pointerId) { this.drag = null; this.sim.steer(this.sim.x); } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    window.addEventListener('pointerdown', () => audio.unlock(), { capture: true });
    const keys = new Set<string>(); window.addEventListener('keydown', (e) => { keys.add(e.key); if (this.state === 'play' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { this.save.seen = true; this.ui.hand(false); } }); window.addEventListener('keyup', (e) => keys.delete(e.key));
    this.keySteer = (dt) => { const d = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0); if (d) this.sim.steer(Math.max(-this.sim.maxX, Math.min(this.sim.maxX, this.sim.targetX)) + d * dt * 9); };
    for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => { if (!(e.target as HTMLElement).closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  }
  private keySteer: (dt: number) => void = () => {};

  frame(now: number) {
    const raw = (now - this.last) / 1000; this.last = now; if (raw > 0 && raw < 0.5) this.watch(raw * 1000);
    // Beeldtijden trillen een beetje; reken met het gemiddelde en werk het verschil ongemerkt weg.
    let real = Math.min(0.1, Math.max(0, raw)); if (raw > 0.002 && raw < 0.05) { this.avg += (raw - this.avg) * 0.08; if (Math.abs(raw - this.avg) < this.avg * 0.45) { this.debt += raw - this.avg; const fix = this.debt * 0.08; this.debt -= fix; real = this.avg + fix; } }
    // het wachten op het resultaat volgt de echte klok, ook als beelden traag zijn
    if (this.endT > 0 && this.state === 'lost' && raw > real) this.endT = Math.max(0.001, this.endT - Math.min(1, raw - real));
    this.advance(real);
  }
  /** Eén beeldje vooruit; ook gebruikt door de schermtests. */
  advance(real: number) {
    if (this.state === 'map') return; // de kaart bedekt alles: niets tekenen, dan scrolt hij soepel
    if (this.state === 'pause') { this.view.render(this.sim, 1, 0, 0); return; }
    let dt = real; if (this.stop > 0) { this.stop -= real; dt = real * 0.04; } else if (this.slow > 0) { this.slow -= real; dt = real * CFG.feel.slowmo; }
    if (this.state === 'home') { this.view.render(this.sim, 1, dt, real); return; }
    this.keySteer(dt);
    this.acc = Math.min(this.acc + dt, 0.12); let n = 0;
    while (this.acc >= CFG.step && n++ < 8) { this.acc -= CFG.step; this.sim.step(); if (this.sim.events.length) { const ev = this.sim.events; this.sim.events = []; for (const e of ev) { this.view.handle(e, this.sim); this.on(e); } } }
    if (this.state === 'play') { const s = this.sim; let hit = 0; for (let i = 0; i < s.nStreams; i++) if (s.streams[i].kind === 2) hit++; const on = s.phase === 'run' || s.phase === 'boss'; audio.water(on ? 0.45 + Math.min(0.55, s.nStreams / 18) : 0, on && s.nStreams ? hit / s.nStreams : 0); this.ui.hud(); }
    if (this.endT > 0) { this.endT -= real; if (this.endT <= 0 && this.result) { this.ui.result = this.result; this.ui.show(this.state === 'won' ? 'won' : 'lost'); } }
    this.view.render(this.sim, this.acc / CFG.step, dt, real);
  }
  private hitstop(t: number) { if (!this.reduced) this.stop = Math.max(this.stop, t); }

  private on(e: SimEvent) {
    switch (e.e) {
      case 'gate': if (e.good) { audio.good(Math.min(7, this.good++)); haptics.medium(); if (this.good === 3 || this.good === 6 || this.good === 10) this.ui.praise(this.good === 3 ? 0 : this.good === 6 ? 1 : 2); this.ui.flash(e.g.k === 'mul' ? 'blauw' : e.g.k === 'add' ? 'groen' : 'geel', 0.22); } else { audio.bad(); haptics.heavy(); this.good = 0; this.ui.flash('rood', 0.35); } break;
      case 'gatehit': audio.gateUp(); break; case 'mobhit': case 'bosshit': audio.hit(); break;
      case 'mobdead': if (e.k !== 'vat') { audio.sizzle(e.k === 'groot'); if (e.k === 'groot') { haptics.medium(); } } break;
      case 'unlock': audio.crack(); audio.pickup(); haptics.medium(); break; case 'lockfail': audio.crack(); audio.bad(); haptics.heavy(); this.ui.flash('rood', 0.35); break;
      case 'contact': audio.hurt(); haptics.light(); if (e.k === 'blok' || e.k === 'schuif') { audio.crack(); haptics.heavy(); } if (e.k === 'groot' || e.k === 'blok' || e.k === 'schuif') this.ui.flash('rood', 0.3); break;
      case 'blast': audio.boom(); haptics.heavy(); break; case 'item': if (e.k === 'munt') { audio.coin(this.sim.coins % 8); this.ui.coin(this.sim.coins); } else if (e.k === 'bewoner') { audio.good(2 + (Math.round(e.z) % 3)); haptics.light(); } else { audio.pickup(); haptics.medium(); } break;
      case 'warn': audio.warn(); break; case 'land': audio.boom(e.z.k === 'ball' ? 0.45 : 0.75); if (e.n) { haptics.medium(); this.ui.flash('rood', 0.22); } break;
      case 'bossin': audio.roar(); audio.music(nummerVan(this.sim.level.id, this.sim.level.world), true); haptics.heavy(); this.ui.bossIn(); break; case 'enrage': audio.roar(); break;
      case 'bossdead': this.ui.bossDead(); audio.boom(); audio.sizzle(true); haptics.success(); this.hitstop(CFG.feel.hitstopBig); if (!this.reduced && this.sim.level.end.t === 'boss') this.slow = CFG.feel.slowmoTime; this.ui.flash('wit', this.reduced ? 0.2 : 0.7); break;
      case 'win': this.finish(true); break; case 'lose': this.finish(false); break;
    }
  }
  private finish(won: boolean) {
    const L = this.sim.level, id = this.level, replay = id < this.save.level, stars = won ? starsFor(L, this.sim.count) : 0, s = this.save;
    const boss = this.sim.boss; const prog = boss ? 0.8 + 0.2 * (1 - boss.hp / boss.max) : this.sim.progress * 0.8; const pick = Math.round((this.sim.coins - this.paidCoins) * CFG.coins.pick * (1 + Math.min(50, id) / 25) * (replay ? CFG.coins.replay : 1)); this.paidCoins = this.sim.coins; const coins = reward(L, won, stars, prog, replay) + pick;
    s.coins += coins; if (won) { s.stars[id] = Math.max(s.stars[id] ?? 0, stars); if (!replay) { s.level = id + 1; s.fails = 0; } } else { if (!replay) s.fails++; this.payHeart(); }
    this.persist(); this.state = won ? 'won' : 'lost'; this.result = { coins, stars }; this.endT = won ? (L.end.t === 'boss' ? 2.1 : 0.95) : 0.4; this.drag = null; audio.water(0, 0); audio.music(null); if (won) setTimeout(() => audio.win(), L.end.t === 'boss' ? 700 : 150); else audio.lose(); haptics.light(); this.ui.leavePlay();
  }

  /** Meet de beeldsnelheid en schakel zo nodig terug in kwaliteit. */
  private watch(ms: number) {
    if (this.qLock || this.state === 'pause') return; this.frames.push(ms); let sum = 0; for (const f of this.frames) sum += f; if (sum < CFG.quality.window * 1000) return;
    const s = this.frames.sort((a, b) => a - b), med = s[Math.floor(s.length * 0.6)]; this.frames = [];
    if (med > CFG.quality.slowMs && this.view.quality > 0) { this.view.setQuality(this.view.quality - 1, false); this.save.tier = this.view.quality; this.persist(); }
  }
}
export { gateGood };
