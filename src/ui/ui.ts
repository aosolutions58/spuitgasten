import { CFG, upgradeCost, type UpgradeKind } from '../config';
import { levelDef, type Game, type State } from '../game';
import { ads } from '../platform/ads';
import type { LevelDef } from '../sim/types';
import { t, type TextKeyX } from '../i18n';
import { audio } from '../platform/audio';
import { KINDS } from '../sim/economy';
import { worldOf } from '../sim/levels';
import { fmt } from '../render/labels';
import { I } from './icons';

const el = (html: string) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild as HTMLElement; };
const BG = ['linear-gradient(#ff9a7a,#b5529e)', 'linear-gradient(#5cc4ff,#2272c8)', 'linear-gradient(#b9ccff,#7a8fe0)', 'linear-gradient(#ff9a4f,#8f3a3e)', 'linear-gradient(#5a4fb8,#232560)', 'linear-gradient(#45d6b0,#1f7a8c)'];
const FL: Record<string, string> = { groen: 'radial-gradient(circle,#5dff8a22 40%,#3dff7a)', blauw: 'radial-gradient(circle,#8ad0ff33 40%,#4aa8ff)', geel: 'radial-gradient(circle,#ffe25a22 40%,#ffd23a)', rood: 'radial-gradient(circle,#ff2a4a00 35%,#ff2a4a)', wit: '#fff' };

export class UI {
  result = { coins: 0, stars: 0 }; private root = document.getElementById('ui')!; private s: Record<string, HTMLElement> = {}; private bar!: HTMLElement; private hpU!: HTMLElement; private hpS!: HTMLElement; private boss!: HTMLElement; private fl!: HTMLElement; private sluier!: HTMLElement; private lastP = -1; private lastH = -1;
  constructor(private g: Game) {
    const mk = (n: string, cls: string, html: string) => { const d = el(`<div class="scr ${cls}">${html}</div>`); this.root.append(d); this.s[n] = d; return d; };
    this.fl = el('<div class="flash"></div>'); this.root.append(this.fl);
    mk('home', 'home', `<div class="top"><div class="rij"><button class="pill hart" data-a="hearts"><i>${I.heart}<b data-h></b></i><span data-t></span></button><div class="pill"><i>${I.coin}</i><span data-c></span></div></div><div class="rij"><button class="btn wit ico" data-a="map" aria-label="${t('home.map')}">${I.map}</button><button class="btn wit ico" data-a="mute" aria-label="${t('a11y.sound')}"></button></div></div>
      <div class="logo" role="img" aria-label="${t('app.title')}"><b>${t('app.top')}</b><b>${t('app.bottom')}</b></div><div class="grow"></div>
      <button class="btn play" data-a="play"><span class="out">${t('home.play')}</span><small class="out" data-l></small></button>
      <div class="ups">${KINDS.map((k) => `<button class="btn up" data-u="${k}"><i>${I[k]}</i><span>${t(('up.' + k) as TextKeyX)}</span><small></small><span class="prijs"></span></button>`).join('')}</div>`);
    mk('play', 'hud', `<div class="top"><div class="lvl" data-l></div><div class="bar"><u></u><i>${I.flame}</i></div><button class="btn wit ico" data-a="pause" aria-label="${t('a11y.pause')}">${I.pause}</button></div><div class="baas"><b class="out"></b><div class="hp"><s></s><u></u></div></div><div class="gepakt"><i>${I.coin}</i><span></span></div><div class="lof out"></div><div class="welkom"></div><div class="spoor"></div><div class="hand">${I.hand}</div>`);
    mk('map', 'map', `<div class="top"><button class="btn wit ico" data-a="home" aria-label="${t('a11y.back')}">${I.back}</button><span class="out">${t('map.title')}</span><div class="pill" style="font-size:calc(var(--u)*4.800)"><i>${I.star}</i><span data-s></span></div></div><div class="scroll"></div>`);
    mk('pause', 'dim', `<div class="kaart"><div class="lint">${t('pause.title')}</div><button class="btn vol" data-a="resume"><span class="out">${t('pause.resume')}</span></button><button class="btn wit half" data-a="again"><span>${t('pause.restart')}</span></button><button class="btn rood half" data-a="home"><span class="out">${t('pause.quit')}</span></button><button class="btn wit ico" data-a="mute" aria-label="${t('a11y.sound')}"></button></div>`);
    mk('hearts', 'dim', ''); mk('leave', 'dim', ''); mk('won', 'dim', ''); mk('lost', 'dim', '');
    this.sluier = el('<div class="sluier"></div>'); this.root.append(this.sluier);
    const p = this.s.play; this.bar = p.querySelector('.bar u')!; this.boss = p.querySelector('.baas')!; this.hpU = p.querySelector('.hp u')!; this.hpS = p.querySelector('.hp s')!;
    this.root.addEventListener('click', (e) => this.click(e)); this.mute(); setInterval(() => this.tick(), 500);
  }
  /** Zachte overgang: scherm dicht, zwaar werk uit het zicht, scherm open. */
  private busy = false;
  private wipe(f: () => void) {
    if (this.busy) return; this.busy = true; const s = this.sluier; s.style.transition = `opacity ${CFG.feel.fadeOut}s ease-in`; s.style.opacity = '1';
    setTimeout(() => { f(); requestAnimationFrame(() => requestAnimationFrame(() => { s.style.transition = `opacity ${CFG.feel.fadeIn}s ease-out`; s.style.opacity = '0'; this.busy = false; })); }, CFG.feel.fadeOut * 1000 + 20);
  }
  private click(e: Event) {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return; const g = this.g, a = b.dataset.a; audio.unlock(); if (this.busy) return;
    if (b.dataset.u) { if (g.buy(b.dataset.u as UpgradeKind)) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } this.home(); return; }
    if (b.dataset.n) { audio.click(); const n = +b.dataset.n; this.wipe(() => g.play(n)); return; } if (!a) return; audio.click();
    
    if (a === 'hearts') { this.heartCard(); return; } if (a === 'dicht') { this.closeCard(); return; }
    if (a === 'fill') { if (g.buyHearts()) { this.home(); this.heartCard(true); } else b.classList.add('nee'), setTimeout(() => b.classList.remove('nee'), 400); return; }
    if (a === 'film') { const spot = b.dataset.f as 'hart' | 'verder' | 'dubbel'; this.busy = true; void g.film(spot).then((ok) => { this.busy = false; if (!ok) return; if (spot === 'hart') { this.home(); this.heartCard(true); } else if (spot === 'dubbel') { b.remove(); this.count(this.s.won.querySelector('[data-c]')!, this.result.coins); } }); return; }
    if (a === 'on') { if (!g.buyGoOn()) { b.classList.add('nee'); setTimeout(() => b.classList.remove('nee'), 400); } return; }
    if (g.state === 'pause' && (a === 'again' || a === 'home') && !b.dataset.ok && g.costs()) { this.leaveCard(a); return; }
    if (b.dataset.ok) { g.leave(); this.s.leave.classList.remove('on'); } if (a === 'resume') this.s.leave.classList.remove('on');
    if (a === 'play') g.play(); else if (a === 'map') this.wipe(() => g.openMap()); else if (a === 'home') this.wipe(() => g.goHome()); else if (a === 'pause') g.pause(); else if (a === 'resume') g.resume(); else if (a === 'again') this.wipe(() => g.play(g.level)); else if (a === 'next') this.wipe(() => g.play(Math.min(g.level + 1, g.save.level))); else if (a === 'mute') { g.toggleMute(); this.mute(); }
  }
  private mute() { this.root.querySelectorAll('[data-a=mute]').forEach((b) => (b.innerHTML = this.g.save.muted ? I.mute : I.sound)); }
  show(st: State) {
    // het startscherm schuift weg terwijl de camera al beweegt
    const h = this.s.home; if (st === 'play' && h.classList.contains('on') && !this.busy) { h.classList.add('uit'); setTimeout(() => h.classList.remove('uit'), 380); }
    if (st !== 'home') this.s.hearts.classList.remove('on'); for (const k in this.s) if (k !== 'hearts') this.s[k].classList.toggle('on', k === st || (k === 'play' && st === 'pause'));
    if (st === 'home') this.home(); if (st === 'map') this.map(); if (st === 'won') this.won(); if (st === 'lost') this.lost();
    if (st === 'play') { this.s.play.querySelector('[data-l]')!.textContent = String(this.g.level); this.lastP = this.lastH = -1; const b = this.g.sim.boss; this.boss.classList.toggle('on', !!b); const e = this.g.sim.level.end.t; this.boss.querySelector('b')!.textContent = e === 'boss' ? t(('boss.' + this.g.sim.level.world) as TextKeyX) : t(('mini.' + (this.g.sim.level.end.kind ?? 1)) as TextKeyX); this.coin(this.g.sim.coins); this.hud(); }
  }
  leavePlay() { this.s.play.querySelector('[data-a=pause]')!.setAttribute('style', 'visibility:hidden'); setTimeout(() => this.s.play.querySelector('[data-a=pause]')!.removeAttribute('style'), 1200); this.hand(false); }
  hand(on: boolean) { this.s.play.querySelector('.hand')!.classList.toggle('on', on); this.s.play.querySelector('.spoor')!.classList.toggle('on', on); }
  /** Kaart met hartjes, over het startscherm heen. */
  heartCard(cheer = false) {
    const g = this.g, n = g.hearts(), full = n >= CFG.hearts.max, c = g.heartPrice(), s = this.s.hearts;
    s.innerHTML = `<div class="kaart${cheer ? ' stil' : ''}"><div class="lint">${t('hearts.title')}</div><button class="btn wit ico kruis" data-a="dicht" aria-label="${t('a11y.close')}">${I.close}</button><div class="harten${cheer ? ' blij' : ''}" role="img" aria-label="${t('a11y.hearts', { n })}">${Array.from({ length: CFG.hearts.max }, (_, i) => `<i class="${i < n ? 'vol' : ''}" style="--d:${i * 0.06}s">${I.heart}</i>`).join('')}</div><div class="regel" data-w>${full ? t('hearts.full') : t('hearts.next', { t: g.heartWait() })}</div><div class="klein">${t('hearts.about')}</div>${full ? `<button class="btn vol" data-a="dicht"><span class="out">${t('hearts.ok')}</span></button>` : `${ads.available ? `<button class="btn wit vol" data-a="film" data-f="hart"><i>${I.film}</i><span>${t('hearts.film')} +1</span></button>` : ''}<button class="btn vol${c > g.save.coins ? ' duur' : ''}" data-a="fill"><span class="out">${t('hearts.fill')}</span><span class="prijs"><i>${I.coin}</i>${fmt(c)}</span></button>`}</div>`;
    s.classList.add('on');
  }
  private closeCard() { this.s.hearts.classList.remove('on'); this.home(); }
  private leaveCard(a: string) {
    const s = this.s.leave; s.innerHTML = `<div class="kaart"><div class="lint">${t('leave.title')}</div><div class="breuk heel">${I.heartL}${I.heartR}</div><div class="regel">${t('leave.text')}</div><button class="btn vol" data-a="resume"><span class="out">${t('leave.on')}</span></button><button class="btn ${a === 'home' ? 'rood' : 'wit'} half" data-a="${a}" data-ok="1"><span${a === 'home' ? ' class="out"' : ''}>${t(a === 'home' ? 'leave.stop' : 'leave.again')}</span></button></div>`;
    this.s.pause.classList.remove('on'); s.classList.add('on');
  }
  private lastLives = -1;
  private tick() {
    if (this.g.state !== 'home') return; const n = this.g.hearts(), h = this.s.home; if (n !== this.lastLives) { this.lastLives = n; this.home(); if (this.s.hearts.classList.contains('on')) this.heartCard(true); }
    const full = n >= CFG.hearts.max, w = full ? '' : this.g.heartWait(); h.querySelector('[data-t]')!.textContent = w; h.querySelector('.hart')!.classList.toggle('vol', full); const c = this.s.hearts.querySelector('[data-w]'); if (c && !full) c.textContent = t('hearts.next', { t: w });
  }
  /** Korte aankondiging bij de start: level, plek en wat er nieuw is. */
  banner(id: number, def: LevelDef) {
    const w = this.s.play.querySelector('.welkom') as HTMLElement, k = 'tip.' + id, tip = def.end.t === 'boss' ? t('tip.boss') : id === 2 || id === 4 || id === 7 ? t(k as TextKeyX) : '';
    w.innerHTML = `<b class="out">${t('home.level', { n: id })}</b><small class="out">${tip || t(('world.' + def.world) as TextKeyX)}</small>`; w.classList.remove('on'); void w.offsetWidth; w.classList.toggle('on', id > 1);
  }
  praise(n: number) { const l = this.s.play.querySelector('.lof') as HTMLElement; l.textContent = t(('praise.' + n) as TextKeyX); l.classList.remove('on'); void l.offsetWidth; l.classList.add('on'); }
  coin(n: number) { const c = this.s.play.querySelector('.gepakt') as HTMLElement; c.classList.toggle('on', n > 0); if (!n) return; c.lastElementChild!.textContent = String(n); const i = c.firstElementChild as HTMLElement; i.style.animation = 'none'; void i.offsetWidth; i.style.animation = ''; }
  bossIn() { this.boss.classList.add('on'); }
  hud() { const s = this.g.sim, p = Math.round(s.progress * 200); if (p !== this.lastP) { this.lastP = p; this.bar.style.width = `calc(${p / 2}% - var(--u)*1)`; } if (s.boss) { const h = Math.round((s.boss.hp / s.boss.max) * 400); if (h !== this.lastH) { this.lastH = h; this.hpU.style.transform = this.hpS.style.transform = `scaleX(${h / 400})`; } } }
  bossDead() { this.lastH = 0; this.hpU.style.transform = this.hpS.style.transform = 'scaleX(0)'; }
  flash(c: string, o: number) { if (this.g.view.reduced && c !== 'rood') return; const f = this.fl; f.style.transition = 'none'; f.style.background = FL[c]; f.style.opacity = String(o); void f.offsetWidth; f.style.transition = 'opacity .32s ease-out'; f.style.opacity = '0'; }

  private home() {
    const g = this.g, s = this.s.home, L = g.save.level, n = g.hearts(); s.querySelector('[data-h]')!.textContent = String(n); s.querySelector('.hart')!.setAttribute('aria-label', t('a11y.hearts', { n })); s.querySelector('.hart')!.classList.toggle('vol', n >= CFG.hearts.max); s.querySelector('[data-t]')!.textContent = n >= CFG.hearts.max ? '' : g.heartWait(); s.querySelector('[data-c]')!.textContent = fmt(g.save.coins); s.querySelector('[data-l]')!.textContent = t('home.level', { n: L }) + (levelDef(L).end.t === 'boss' ? ' – ' + t('home.boss') : '');
    for (const k of KINDS) { const b = s.querySelector(`[data-u=${k}]`)!, l = g.save.up[k], max = l >= CFG.upgrades[k].max, c = upgradeCost(k, l); b.querySelector('small')!.textContent = t('up.lvl', { n: l + 1 }); b.querySelector('.prijs')!.innerHTML = max ? t('home.max') : `<i>${I.coin}</i>${fmt(c)}`; b.classList.toggle('duur', max || c > g.save.coins); }
  }
  private map() {
    const g = this.g, sv = g.save, box = this.s.map.querySelector('.scroll')!; let tot = 0; for (let i = 1; i <= 50; i++) tot += sv.stars[i] ?? 0; this.s.map.querySelector('[data-s]')!.textContent = `${tot}/150`;
    const node = (id: number, i: number) => { const st = sv.stars[id] ?? 0, now = id === sv.level, open = id <= sv.level, end = id % 10 === 0; return `<div class="lv${now ? ' nu' : ''}${open ? '' : ' dicht'}${end ? ' eind' : ''}" style="--o:calc(var(--u)*${[0, 2.5, 4, 2.5, 0][i % 5]})"><button class="btn" ${open ? `data-n="${id}"` : 'disabled'} aria-label="${t('home.level', { n: id })}">${open ? `<span${now ? ' class="out"' : ''}>${id}</span>` : I.lock}</button><div class="s">${st ? [1, 2, 3].map((k) => `<i>${k <= st ? I.star : I.starOff}</i>`).join('') : ''}</div></div>`; };
    let h = ''; for (let w = 1; w <= 5; w++) h += `<section class="wereld" style="--bg:${BG[w - 1]}"><h3 class="out">${t(('world.' + w) as TextKeyX)}</h3><div class="pad">${Array.from({ length: 10 }, (_, i) => node((w - 1) * 10 + i + 1, i)).join('')}</div></section>`;
    const from = 51 + Math.floor(Math.max(0, sv.level - 51) / 10) * 10; h += `<section class="wereld" style="--bg:${BG[5]}"><h3 class="out">${t('world.endless')}</h3>${sv.level > 50 ? `<div class="pad">${Array.from({ length: 10 }, (_, i) => node(from + i, i)).join('')}</div>` : `<div style="text-align:center">${t('map.locked')}</div>`}</section>`;
    box.innerHTML = h; const cur = box.querySelector('.nu') as HTMLElement | null; if (cur) { const w = cur.closest('.wereld') as HTMLElement; box.scrollTop = Math.max(0, w.offsetTop - (box as HTMLElement).offsetTop - 8 + (worldOf(sv.level) > 5 ? 0 : 0)); }
  }
  private won() {
    const r = this.result, g = this.g, s = this.s.won; s.innerHTML = `<div class="kaart"><div class="lint">${t(g.sim.level.end.t === 'boss' ? 'win.boss' : 'win.title')}</div><div class="sterren" role="img" aria-label="${t('a11y.stars', { n: r.stars })}">${[1, 2, 3].map((k) => `<i class="${k <= r.stars ? 'aan' : ''}" style="--d:${0.15 + k * 0.22}s">${I.starOff}${k <= r.stars ? I.star : ''}</i>`).join('')}</div><div class="regel"><i>${I.crew}</i><span>${t('win.crew')}: ${fmt(g.sim.count)}</span></div><div class="regel groot"><i>${I.coin}</i><span class="out" data-c>+0</span></div>${ads.available ? `<button class="btn wit half" data-a="film" data-f="dubbel"><i>${I.film}</i><span>${t('win.double')}</span></button>` : ''}<button class="btn vol" data-a="next"><span class="out">${t('win.next')}</span></button><button class="btn wit half" data-a="home"><span>${t('win.home')}</span></button></div>`;
    for (let k = 1; k <= r.stars; k++) setTimeout(() => { if (g.state === 'won') audio.star(k); }, 150 + k * 220); this.count(s.querySelector('[data-c]')!, r.coins); this.rain(s);
  }
  private count(e: Element, n: number) { let i = 0; const st = 12, f = () => { if (!e.isConnected) return; i++; e.textContent = '+' + Math.round((n * i) / st); audio.coin(i); if (i < st) setTimeout(f, 55); }; setTimeout(f, 300); }
  /** Slingers over het winstscherm. */
  private rain(s: HTMLElement) { if (this.g.view.reduced) return; const C = ['#ff4a5e', '#ffd23a', '#35d06a', '#2fb8ff', '#b06aff', '#fff']; const d = el(`<div class="slinger">${Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${C[i % 6]};--d:${((i * 13) % 30) / 20}s;--x:${((i * 29) % 40) - 20}vw;--t:${1.9 + ((i * 7) % 12) / 10}s"></i>`).join('')}</div>`); s.prepend(d); setTimeout(() => d.remove(), 4800); }
  private lost() {
    const g = this.g, b = g.sim.boss, s = this.s.lost; const n = b ? Math.max(1, Math.ceil((b.hp / b.max) * 100)) : Math.floor(g.sim.progress * 100);
    const h = g.hearts(), c = g.againPrice(), on = g.canGoOn();
    s.innerHTML = `<div class="kaart"><div class="lint">${t('lose.title')}</div><div class="rest"><div class="breuk">${I.heartL}${I.heartR}</div><div class="harten mini">${Array.from({ length: CFG.hearts.max }, (_, i) => `<i class="${i < h ? 'vol' : i === h ? 'weg' : ''}">${I.heart}</i>`).join('')}</div></div><div class="stand"><span>${t(b ? 'lose.boss' : 'lose.text', { n })}</span><div class="balk"><u style="--w:${b ? 100 - n : n}%"></u></div></div><div class="regel"><i>${I.coin}</i><span class="out">+${this.result.coins}</span></div>${on ? `<button class="btn vol dubbel${c > g.save.coins ? ' duur' : ''}" data-a="on"><span class="out">${t('lose.on')}<small>${t('lose.onsub')}</small></span><span class="prijs"><i>${I.coin}</i>${fmt(c)}</span></button>${ads.available ? `<button class="btn wit half" data-a="film" data-f="verder"><i>${I.film}</i><span>${t('lose.on')}</span></button>` : ''}` : ''}<button class="btn wit half" data-a="again"><span>${t('lose.retry')}</span></button><button class="btn wit half" data-a="home"><span>${t('lose.home')}</span></button></div>`;
  }
}
