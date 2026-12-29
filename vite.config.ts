import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

// Op GitHub Pages staat het spel in /spuitgasten/ en, via de repo hydrosquad, ook in /hydrosquad/. Voor Capacitor: BASE=./ npm run build
const BASE = process.env.BASE ?? '/spuitgasten/';
/** Maakt sw.js met een lijst van alle bestanden, zodat het spel offline werkt. Elk adres heeft een eigen cache, want beide sites delen dezelfde opslag. */
function offline(): Plugin {
  return {
    name: 'offline', apply: 'build',
    generateBundle(_o, bundle) {
      const pub = join(import.meta.dirname, 'public'); const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
      const statics = walk(pub).map((f) => relative(pub, f).replaceAll('\\', '/')); const h = createHash('sha256');
      for (const f of statics) h.update(readFileSync(join(pub, f))); for (const k of Object.keys(bundle).sort()) { const b = bundle[k]; h.update(k).update(b.type === 'chunk' ? b.code : b.source); }
      const files = ['./', ...statics, ...Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html')];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const P='${BASE.replace(/\W/g, '') || 'app'}-',C=P+'${h.digest('hex').slice(0, 12)}',F=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith(P)&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.open(C).then(c=>c.match('./',{ignoreVary:true}))));return}
e.respondWith(caches.open(C).then(c=>c.match(r,{ignoreSearch:true,ignoreVary:true})).then(m=>m||fetch(r)))});
` });
    },
  };
}
export default defineConfig({ base: BASE, plugins: [offline()], build: { target: 'es2021', chunkSizeWarningLimit: 1200 } });
