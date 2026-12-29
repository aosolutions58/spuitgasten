import './ui/style.css';
import { Game } from './game';
import { lang, t } from './i18n';

document.title = t('app.title'); document.documentElement.lang = lang;
const canvas = document.getElementById('game') as HTMLCanvasElement;
async function boot() {
  try { await Promise.race([document.fonts.load('40px Spuitgasten', '0123456789×+-ABC'), new Promise((r) => setTimeout(r, 3000))]); } catch { /* systeemletter als terugval */ }
  let game: Game;
  try { game = new Game(canvas); } catch (err) { console.warn(err); document.getElementById('boot')!.textContent = t('error.webgl'); return; }
  game.start();
  const b = document.getElementById('boot')!; b.classList.add('weg'); setTimeout(() => b.remove(), 450);
  if (new URLSearchParams(location.search).has('test')) (window as unknown as { __game: Game }).__game = game;
}
void boot();
if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load', () => { navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => { /* zonder offline-cache verder */ }); });
