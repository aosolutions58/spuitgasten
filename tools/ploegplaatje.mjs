// Maakt het plaatje van de ploeg voor het laadscherm uit de echte 3D-modellen (doorzichtige achtergrond, daarna ffmpeg naar webp)
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright'); mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 600, height: 844 }, deviceScaleFactor: 2 });
await p.addInitScript(() => localStorage.setItem('spuitgasten.v1', JSON.stringify({ coins: 0, level: 3, stars: {}, up: { crew: 12, power: 0, rate: 0 }, muted: true, fails: 0, seen: true, tier: 0 })));
await p.goto((process.env.URL ?? 'http://localhost:4173/spuitgasten/') + '?test&q=2'); await p.waitForFunction(() => window.__game); await p.waitForTimeout(1500);
const url = await p.evaluate(() => {
  const g = window.__game, v = g.view, r = v.renderer; g.freeze = true; v.scene.fog = null; const crew = [v.crewHi, v.crewLo].flatMap((f) => [f?.mesh ?? f]);
  for (const o of v.scene.children) if (o.isMesh || o.isGroup) o.visible = crew.includes(o) && o.count > 0;
  r.setPixelRatio(4.5); r.setSize(600, 844, false); const c = document.createElement('canvas'), W = c.width = r.domElement.width, H = c.height = r.domElement.height, x = c.getContext('2d', { willReadFrequently: true });
  const foto = (kleur) => { v.scene.background = null; r.setClearColor(kleur, 1); r.clear(); r.render(v.scene, v.cam); x.drawImage(r.domElement, 0, 0); return x.getImageData(0, 0, W, H); };
  const B = foto(0x000000), A = foto(0xffffff); let l = W, t = H, R = 0, o = 0;
  for (let i = 0; i < B.data.length; i += 4) { const a = 255 - Math.max(0, A.data[i + 1] - B.data[i + 1]); if (a > 8) { for (let k = 0; k < 3; k++) B.data[i + k] = Math.min(255, (B.data[i + k] * 255) / a); const X = (i / 4) % W, Y = Math.floor(i / 4 / W); l = Math.min(l, X); R = Math.max(R, X); t = Math.min(t, Y); o = Math.max(o, Y); } B.data[i + 3] = a > 8 ? a : 0; }
  x.clearRect(0, 0, W, H); x.putImageData(B, 0, 0); const d = document.createElement('canvas'); d.width = R - l + 1; d.height = o - t + 1; d.getContext('2d').drawImage(c, -l, -t); return d.toDataURL('image/png');
});
writeFileSync('shots/ploeg.png', Buffer.from(url.split(',')[1], 'base64')); await b.close();
mkdirSync('public/laden', { recursive: true }); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'shots/ploeg.png', '-vf', 'scale=960:-1:flags=lanczos', '-c:v', 'libwebp', '-quality', '80', 'public/laden/ploeg.webp']);
