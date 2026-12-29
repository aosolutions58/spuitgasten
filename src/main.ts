import './ui/style.css';
import { Game } from './game';
import { lang, t } from './i18n';

document.title = t('app.title'); document.documentElement.lang = lang;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const el = document.getElementById('boot')!, test = new URLSearchParams(location.search).has('test');
/** Zo lang duurt de logo-animatie; het spel laadt ondertussen. */
const LOGO = test ? 0 : 2000;
const wacht = (ms: number) => new Promise((r) => setTimeout(r, ms));
const balk = (v: number) => { (el.querySelector('.laad u') as HTMLElement).style.transform = `translateX(${v - 100}%)`; };
async function boot() {
  balk(35);
  try { await Promise.race([document.fonts.load('40px Spuitgasten', '0123456789×+-ABC'), wacht(3000)]); } catch { /* systeemletter als terugval */ }
  balk(65); await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 200); });
  let game: Game;
  try { game = new Game(canvas); } catch (err) { console.warn(err); el.innerHTML = '<div class="fond"></div><p style="inset:40% 10% auto;margin:0"></p>'; el.querySelector('p')!.textContent = t('error.webgl'); return; }
  game.start(); balk(100);
  if (test) (window as unknown as { __game: Game }).__game = game;
  await wacht(Math.max(test ? 0 : 350, LOGO - performance.now()));
  // Een golf water spoelt het logo weg; halverwege is alles bedekt en komt het spel tevoorschijn
  if (test) { el.remove(); return; }
  el.classList.add('weg'); await wacht(525); el.classList.add('open'); await wacht(560); el.remove();
}
void boot();
if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load', () => { navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => { /* zonder offline-cache verder */ }); });
