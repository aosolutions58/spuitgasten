// Beeldjes van het laadscherm op vaste momenten: node tools/laadscherm.mjs (SIZE=390x844)
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [W, H] = (process.env.SIZE ?? '390x844').split('x').map(Number), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: W, height: H }, reducedMotion: process.env.RUSTIG ? 'reduce' : 'no-preference' }), errs = [];
p.on('pageerror', (e) => errs.push(String(e))); const URL_ = process.env.URL ?? 'http://localhost:4173/spuitgasten/';
// Losse momenten: animaties stilgezet, zodat het beeld niet van de testmachine afhangt
await p.route('**/assets/*.js', (r) => r.abort()); await p.goto(URL_); let i = 0;
const zet = async (t) => { await p.evaluate((t) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; } }, t); await p.screenshot({ path: `shots/laad${i++}-${W}.png` }); };
await p.evaluate(() => { document.querySelector('.laad u').style.transform = 'translateX(-35%)'; }); for (const t of [350, 650, 850, 1100, 2000]) await zet(t);
await p.evaluate(() => document.getElementById('boot').classList.add('weg')); for (const t of [250, 420, 525]) { await p.evaluate((t) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = a.animationName === 'b-golf' ? t : 5100; } }, t); await p.screenshot({ path: `shots/laad${i++}-${W}.png` }); }
await p.evaluate(() => { document.getElementById('boot').classList.add('open'); for (const a of document.getAnimations()) a.currentTime = a.animationName === 'b-golf' ? 800 : 5000; }); await p.screenshot({ path: `shots/laad${i++}-${W}.png` });
await p.unroute('**/assets/*.js'); const t0 = Date.now(); await p.goto(URL_); await p.waitForSelector('#boot', { state: 'detached', timeout: 20000 }); console.log('laadscherm weg na', Date.now() - t0, 'ms, fouten:', errs.length); await p.screenshot({ path: `shots/laad${i}-${W}.png` }); await b.close();
