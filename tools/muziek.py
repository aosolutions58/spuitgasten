"""Maakt alle muziek van het spel: eigen composities, volledig met code opgebouwd (numpy), daarna naar mp3 (ffmpeg).
Gebruik: python3 tools/muziek.py [naam ...]   ->  public/muziek/<naam>.mp3
Elk nummer is een naadloze lus: noten, galm en echo lopen rond. Het bestand heeft MARGE seconden extra voor en na de
lus, zodat het spel precies kan herhalen zonder tik (zie LUS in src/platform/audio.ts)."""
import json, os, subprocess, sys
import numpy as np

SR, MARGE = 44100, 0.25
HERE = os.path.dirname(os.path.abspath(__file__)); UIT = os.path.join(HERE, '..', 'public', 'muziek')
hz = lambda n: 440 * 2 ** ((n - 69) / 12)

def band(x, lo=0, hi=1e9, steil=4):
    """Zacht bandfilter via FFT."""
    X = np.fft.rfft(x, axis=-1); f = np.fft.rfftfreq(x.shape[-1], 1 / SR) + 1e-6
    H = 1 / np.sqrt(1 + (f / hi) ** (2 * steil))
    if lo: H = H / np.sqrt(1 + (lo / f) ** (2 * steil))
    return np.fft.irfft(X * H, x.shape[-1], axis=-1)

class Nummer:
    def __init__(s, bpm, maten, swing=0.0, seed=1):
        s.st = 60 / bpm / 4; s.maten = maten; s.L = int(round(maten * 16 * s.st * SR)); s.swing = swing
        s.rng = np.random.default_rng(seed); s.bus = {}; s.kicks = []; s.memo = {}
    def tijd(s, stap): return (stap + (s.swing if int(stap) % 2 else 0)) * s.st
    def zet(s, bus, stap, x, vol=1.0, pan=0.0, los=0.0):
        """Legt een klank in een bus; wat voorbij het einde valt loopt door aan het begin."""
        b = s.bus.setdefault(bus, np.zeros((2, s.L))); i = int((s.tijd(stap) + s.rng.uniform(0, los)) * SR)
        if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)]) * 1.2
        idx = (i + np.arange(x.shape[1])) % s.L; np.add.at(b, (0, idx), x[0] * vol); np.add.at(b, (1, idx), x[1] * vol)
    def cache(s, key, maak):
        if key not in s.memo: s.memo[key] = maak()
        return s.memo[key]

    # ---- instrumenten ----
    def toon(s, n, stappen, helder=6.0, dicht=8.0, vorm='zaag', stemmen=1, ontstem=9, hou=0.7, att=0.004, los=0.06, glij=None):
        """Additieve toon: elke boventoon dooft sneller uit, als een filter dat dichtloopt. Geen aliasing."""
        def maak():
            dur = stappen * s.st; N = int((dur + los) * SR); t = np.arange(N) / SR; uit = np.zeros((2, N)); r = np.random.default_rng(int(n * 7) + stemmen)
            for v in range(stemmen):
                d = 0 if stemmen == 1 else (v / (stemmen - 1) * 2 - 1); f = hz(n) * 2 ** (d * ontstem / 1200)
                ph = 2 * np.pi * f * t if glij is None else 2 * np.pi * np.cumsum(f * 2 ** (glij / 12 * np.exp(-t / 0.045))) / SR
                ph = ph + r.uniform(0, 6.28) * (stemmen > 1); x = np.zeros(N)
                for k in range(1, int(min(60, 15000 / f)) + 1):
                    if vorm == 'blok' and k % 2 == 0: continue
                    a = 1 / k; b = np.exp(-(k * f / 1000) / helder) if helder else 1
                    x += a * b * np.exp(-t * dicht * (k * f / 1000) ** 0.8) * np.sin(k * ph)
                p = d * 0.7; uit[0] += x * np.cos((p + 1) * np.pi / 4); uit[1] += x * np.sin((p + 1) * np.pi / 4)
            e = np.minimum(1, t / att) * (hou + (1 - hou) * np.exp(-t * 9)); e *= np.clip((dur + los - t) / los, 0, 1) ** 1.5
            return uit * e / np.sqrt(stemmen)
        return s.cache(('t', n, stappen, helder, dicht, vorm, stemmen, ontstem, hou, att, los, glij), maak)
    def snaar(s, n, stappen, demp=0.996, helder=5000, gedempt=False):
        """Tokkelsnaar (Karplus-Strong), voor gitaar en slapbas."""
        def maak():
            P = max(2, int(round(SR / hz(n)))); N = int((stappen * s.st + 0.05) * SR); r = np.random.default_rng(n)
            cur = band(np.tile(r.uniform(-1, 1, P), 3), 0, helder)[P:2 * P]; cur = cur - cur.mean(); rijen = []
            for _ in range(N // P + 1): rijen.append(cur); cur = demp * (0.5 * cur + 0.25 * np.roll(cur, 1) + 0.25 * np.roll(cur, -1))
            x = np.concatenate(rijen)[:N]; t = np.arange(N) / SR; x = x * np.clip((N / SR - t) / 0.03, 0, 1)
            return x * np.exp(-t * (38 if gedempt else 0))
        return s.cache(('s', n, stappen, demp, helder, gedempt), maak)
    def kick(s, laag=46, lang=0.3, tik=0.5):
        def maak():
            t = np.arange(int(lang * SR)) / SR; f = laag + 150 * np.exp(-t * 42) + 40 * np.exp(-t * 11); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7 / lang * 0.55)
            x += tik * band(np.random.default_rng(1).normal(size=t.size), 1500, 7000) * np.exp(-t * 320); return np.tanh(x * 1.9) * np.clip((lang - t) / 0.03, 0, 1)
        return s.cache(('k', laag, lang, tik), maak)
    def snare(s, toon=190, lang=0.24, ruis=1.0):
        def maak():
            t = np.arange(int(lang * SR)) / SR; r = np.random.default_rng(2); x = 0.75 * np.sin(2 * np.pi * toon * t + 3 * np.exp(-t * 60)) * np.exp(-t * 26) + 0.4 * np.sin(2 * np.pi * toon * 1.6 * t) * np.exp(-t * 34)
            x += ruis * 0.55 * band(r.normal(size=t.size), 1400, 10500, 2) * np.exp(-t * 17); return np.tanh(x * 1.7) * np.clip((lang - t) / 0.02, 0, 1)
        return s.cache(('n', toon, lang, ruis), maak)
    def klap(s):
        def maak():
            t = np.arange(int(0.26 * SR)) / SR; e = sum(np.where(t >= d, np.exp(-(t - d) * v), 0) for d, v in ((0, 160), (0.011, 160), (0.023, 22))); r = np.random.default_rng(3)
            return np.tanh(np.stack([band(r.normal(size=t.size), 900, 6500, 2) for _ in range(2)]) * e * 0.8) * np.clip((0.26 - t) / 0.03, 0, 1)
        return s.cache('klap', maak)
    def hat(s, lang=0.05):
        def maak():
            t = np.arange(int(lang * 4 * SR)) / SR; r = np.random.default_rng(4); m = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (3170, 4210, 5430, 6790, 8090))
            return band(r.normal(size=t.size) * 0.8 + m * 0.2, 6800, 14000, 3) * np.exp(-t / lang * 1.6) * 0.5 * np.clip((lang * 4 - t) / 0.01, 0, 1)
        return s.cache(('h', lang), maak)
    def bekken(s):
        def maak():
            t = np.arange(int(1.8 * SR)) / SR; r = np.random.default_rng(5); return np.stack([band(r.normal(size=t.size), 3200, 13000, 2) for _ in range(2)]) * np.exp(-t * 2.6) * np.minimum(1, t / 0.003) * 0.4
        return s.cache('bekken', maak)
    def tom(s, f):
        t = np.arange(int(0.3 * SR)) / SR; return np.tanh(1.5 * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.6 * np.exp(-t * 30))) / SR) * np.exp(-t * 11))
    def oploop(s, stappen):
        """Ruis die aanzwelt naar een nieuw deel."""
        t = np.linspace(0, 1, int(stappen * s.st * SR)); r = np.random.default_rng(6); a, b = (band(r.normal(size=t.size), lo, hi, 2) for lo, hi in ((400, 2500), (2500, 11000)))
        return (a * (1 - t) + b * t) * t ** 2.2 * 0.5

    # ---- mengen ----
    def slag(s, stap, vol=1.0, **k): s.zet('drums', stap, s.kick(**k), vol); s.kicks.append(int(s.tijd(stap) * SR))
    def sterk(s, x):
        """Sterkte van de luide stukken, zodat elke bus op een vaste plek in de mix komt."""
        n = SR // 20; k = x.shape[1] // n; e = np.sqrt((x[:, :n * k].reshape(2, k, n) ** 2).mean((0, 2))); return np.percentile(e[e > e.max() * 0.1], 80) + 1e-9
    def meng(s, bussen, doel=0.17):
        """bussen: naam -> (volume, galm, echo, duiken met de kick, laag af in Hz)."""
        L = s.L; r = np.random.default_rng(9); t = np.arange(int(1.7 * SR)) / SR
        ir = np.zeros((2, L)); n = min(L, t.size)
        for c in range(2): ir[c, :n] = (band(r.normal(size=t.size), 260, 5200, 2) * np.exp(-t * 4.2) * np.minimum(1, t / 0.012))[:n]
        ir /= np.sqrt((ir ** 2).sum(1, keepdims=True)); IR = np.fft.rfft(ir, axis=1)
        duik = np.ones(L); d = np.arange(int(0.24 * SR)) / (0.24 * SR); vorm = 1 - (1 - d) ** 1.6
        for k in s.kicks: i = (k + np.arange(d.size)) % L; duik[i] = np.minimum(duik[i], vorm)
        mix = np.zeros((2, L)); galm = np.zeros((2, L)); st8 = int(3 * s.st * SR)
        for naam, x in s.bus.items():
            v, g, e, dk, lo = bussen[naam]; x = band(x, lo, 16500, 2); x = x / s.sterk(x)
            if naam == 'bas': x = x + 0.55 * band(np.tanh(x * 2.2), 350, 3000, 2)  # boventonen, zodat ook een telefoon de bas laat horen
            x = x * v * (1 - dk + dk * duik)
            if e:
                w = band(x, 350, 4200, 2)
                for j in range(1, 5): x = x + np.roll(w[::-1] if j % 2 else w, st8 * j, axis=1) * e * 0.5 ** (j - 1)
            mix += x; galm += x * g
        mix += np.fft.irfft(np.fft.rfft(galm, axis=1) * IR, L, axis=1)
        F = np.fft.rfftfreq(L, 1 / SR) + 1; eq = 10 ** ((-2.5 / (1 + (F / 110) ** 2) + 3.0 / (1 + (1500 / F) ** 2)) / 20); mix = np.fft.irfft(np.fft.rfft(mix, axis=1) * eq, L, axis=1)
        m, z = mix.mean(0), (mix[0] - mix[1]) / 2; z = band(z, 160); mix = np.stack([m + z, m - z])  # bas in het midden
        for _ in range(6): mix *= doel / np.sqrt((np.tanh(mix) ** 2).mean())
        return np.tanh(mix) * 0.97
    def schrijf(s, naam, mix):
        m = int(MARGE * SR); i = np.arange(-m, s.L + m) % s.L; os.makedirs(UIT, exist_ok=True); pcm = (np.clip(mix[:, i].T, -1, 1) * 32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', os.path.join(UIT, naam + '.mp3')], input=pcm, check=True)
        X = np.abs(np.fft.rfft(mix.mean(0))) ** 2; f = np.fft.rfftfreq(s.L, 1 / SR); tot = X.sum(); d = lambda a, b: round(100 * X[(f >= a) & (f < b)].sum() / tot)
        print(f"{naam:10} {s.L / SR:.3f}s piek {np.abs(mix).max():.2f} rms {np.sqrt((mix ** 2).mean()):.3f} laag<120 {d(0, 120)}% 120-500 {d(120, 500)}% 500-3k {d(500, 3000)}% hoog {d(3000, 2e4)}% telefoon {np.sqrt((band(mix, 400) ** 2).mean()):.3f}"); return s.L / SR

def rij(p):
    """'x..o' -> lijst (stap, teken)"""
    return [(i, c) for i, c in enumerate(p.replace(' ', '').replace('|', '')) if c != '.']

def straat(baas=False):
    """Vette funk met breakbeat: slapbas, blazers en gitaarhakjes in E dorisch."""
    s = Nummer(122, 16, swing=0.14, seed=3); A = 40
    BAS = [[(0, 0, 2), (3, 0, 1), (5, 12, 1), (6, 10, 1), (8, 0, 1), (10, 3, 1), (11, 5, 2), (14, 10, 1), (15, 12, 1)],
           [(0, 0, 2), (3, 0, 1), (5, 12, 1), (6, 10, 1), (8, 7, 1), (9, 5, 1), (10, 3, 2), (13, -2, 1), (14, -1, 2)]]
    grond = [0, 0, 0, 0, 0, 0, 5, 5, 0, 0, 5, 5, 0, 0, 3, -2]
    akk = {0: [55, 59, 62, 66], 5: [55, 57, 61, 64], 3: [55, 59, 62, 67], -2: [54, 57, 62, 66]}
    HAAK = [[(0, 76, 1), (2, 79, 1), (3, 81, 2), (6, 79, 1), (8, 76, 3), (14, 74, 1), (15, 76, 1)], [(3, 71, 1), (4, 74, 2), (7, 76, 4)],
            [(0, 76, 1), (2, 79, 1), (3, 81, 2), (6, 83, 1), (8, 81, 3), (12, 79, 1), (14, 78, 1)], [(0, 76, 4), (6, 74, 1), (8, 71, 1), (10, 74, 1), (11, 76, 4)]]
    for m in range(16):
        o = m * 16; g = grond[m]; vol = m % 8 == 7; deel = m // 4
        for i, c in rij('x.....x...x..x..' if m % 2 else 'x..x......x.....'): s.slag(o + i, 1.0)
        for i, c in rij('....x.......x...'): s.zet('drums', o + i, s.snare(), 0.9); s.zet('klap', o + i, s.klap(), 0.35)
        for i, c in rij('.......x.x.....x'): s.zet('drums', o + i, s.snare(lang=0.12), 0.16)
        for i in range(16):
            if i % 2 == 0 or baas or i in (3, 11): s.zet('hat', o + i, s.hat(0.12 if i == 14 else 0.035), 0.95 if i % 4 == 2 else 0.5, 0.25)
        if vol:
            for j, i in enumerate((10, 11, 12, 13, 14, 15)): s.zet('drums', o + i, s.tom([210, 210, 160, 160, 115, 115][j]) if m == 15 else s.snare(lang=0.14), 0.55)
        if m in (0, 8) or (baas and m % 4 == 0): s.zet('bekken', o, s.bekken(), 0.8)
        for i, n, l in BAS[m % 2]:
            n += A + g - (12 if g == 5 and n > 9 else 0); s.zet('bas', o + i, s.toon(n - 12, l, helder=1.1, dicht=2.2, hou=0.8, los=0.03), 0.9)
            s.zet('slap', o + i, s.snaar(n, l, 0.994, 7000), 0.75)
        ch = akk[g]
        for i, c in rij('..x.x..x..x..xx.'):
            for j, n in enumerate(ch): s.zet('gitaar', o + i + j * 0.05, s.snaar(n + 12, 1, 0.985, 6500, c == 'x' and i % 4 != 2), 0.34, -0.55)
        if deel or baas:
            for i, l in ((0, 1), (3, 1), (10, 2)) if m % 2 == 0 else ((6, 1), (7, 3)):
                if deel == 2 and m % 2 == 0 and not baas: continue
                for n in ch: s.zet('blazers', o + i, s.toon(n + 0, l, helder=4.5, dicht=0.3, stemmen=3, ontstem=8, hou=0.85, att=0.018, los=0.05, glij=-1.0), 0.27)
        if deel >= 2 or baas:
            for i, n, l in HAAK[m % 4]:
                s.zet('lead', o + i, s.toon(n - 12, l, helder=5, dicht=0.2, stemmen=3, ontstem=7, hou=0.85, att=0.014, los=0.06, glij=-1.2), 0.5)
                if baas or deel == 3: s.zet('lead', o + i, s.toon(n, l, helder=2.2, dicht=0.6, stemmen=3, ontstem=9, hou=0.8, att=0.014, los=0.06), 0.2)
        if m % 8 == 7: s.zet('fx', o + 8, s.oploop(8), 0.5)
    return s, s.meng({'drums': (0.95, .05, 0, 0, 30), 'klap': (.3, .16, 0, 0, 300), 'hat': (.16, .03, 0, 0, 5000), 'bekken': (.16, .1, 0, 0, 2000), 'bas': (.62, 0, 0, .35, 34), 'slap': (.36, .03, 0, .2, 180), 'gitaar': (.3, .1, .1, .15, 350), 'blazers': (.5, .2, .1, .2, 180), 'lead': (.56, .2, .18, .15, 220), 'fx': (.16, .2, 0, .2, 300)}, .19 if baas else .17)

def nacht(baas=False):
    """Donkere trap/hiphop: diepe 808, ratelende hihats, klokjes en strijkers in F mineur."""
    s = Nummer(146, 16, seed=5); W = [29, 29, 37, 36, 29, 29, 34, 36] * 2
    akk = {29: [53, 56, 60, 63], 37: [53, 56, 61, 65], 36: [52, 55, 60, 64], 34: [53, 58, 61, 65]}
    KLOK = [[(0, 72), (3, 80), (6, 79), (10, 75), (12, 77)], [(0, 72), (3, 77), (6, 75), (10, 72), (13, 68)], [(0, 73), (3, 80), (6, 79), (10, 77), (12, 80)], [(0, 79), (3, 76), (6, 72), (8, 76), (10, 79), (12, 84)]]
    K808 = ['x.....x...x.....', 'x..x......x...x.', 'x.....x...x..x..', 'x..x..x...x.x...']
    HATS = ['x.x.x.x.x.x.x.x.', 'x.x.x.xxx.x.t.x.', 'x.x.x.x.x.r.x.x.', 'x.t.x.x.x.x.r.r.']
    HAAK = [[(0, 77, 5), (6, 80, 1), (7, 79, 3), (11, 77, 4)], [(0, 75, 3), (4, 72, 6), (12, 75, 2), (14, 77, 2)], [(0, 80, 5), (6, 82, 1), (7, 80, 3), (11, 77, 4)], [(0, 79, 6), (7, 76, 3), (11, 79, 4)]]
    for m in range(16):
        o = m * 16; w = W[m]; ch = akk[w]; deel = m // 4; stil = deel == 0 and not baas
        slagen = [i for i, _ in rij(K808[m % 4])]
        for j, i in enumerate(slagen):
            s.slag(o + i, 1.0, laag=42, lang=0.22, tik=0.8); l = (slagen[j + 1] if j + 1 < len(slagen) else 16) - i; n = w + (12 if j == 2 and m % 2 else 0)
            s.zet('bas', o + i, s.toon(n, min(l, 7) * 0.95, helder=0.32, dicht=0.5, hou=0.75, los=0.08, glij=7 if j == 2 else 2), 1.0)
        s.zet('drums', o + 8, s.snare(205, 0.22, 1.1), 0.85); s.zet('klap', o + 8, s.klap(), 0.9)
        if m % 4 == 3: s.zet('klap', o + 14, s.klap(), 0.45); s.zet('drums', o + 15, s.snare(230, .12), 0.4)
        if baas: s.zet('klap', o + 4, s.klap(), 0.4); s.zet('klap', o + 12, s.klap(), 0.4)
        for i, c in rij(HATS[(m + deel) % 4]):
            for q in range({'x': 1, 'r': 4, 't': 3}[c]): s.zet('hat', o + i + q * 2 / {'x': 2, 'r': 4, 't': 3}[c], s.hat(0.03), (0.8 if i % 4 == 0 else 0.55) * (0.65 + 0.12 * q), 0.3 * (-1) ** (i // 2))
        if m % 2: s.zet('hat', o + 6, s.hat(0.16), 0.6, -0.3)
        if m in (0, 8) or (baas and m % 4 == 0): s.zet('bekken', o, s.bekken(), 0.9)
        for i, n in KLOK[m % 4]:
            for h, v, d in ((1, 1, 5), (2.76, .35, 11), (5.4, .16, 20)):
                t = np.arange(int(0.9 * SR)) / SR; s.zet('klok', o + i, np.sin(2 * np.pi * hz(n) * h * t) * np.exp(-t * d) * np.minimum(1, t / .002) * np.clip((.9 - t) / .1, 0, 1), 0.34 * v, 0.3 if i % 4 else -0.3)
            s.zet('klok', o + i, s.snaar(n - 12, 3, 0.99, 3500), 0.3)
        if not stil:
            for n in ch: s.zet('pad', o, s.toon(n, 15.5, helder=1.5 + deel * .4, dicht=0.02, stemmen=5, ontstem=13, hou=1, att=0.12, los=0.2), 0.22)
        if baas:
            for i, _ in rij('x..x..x.x..x..x.'): s.zet('stoot', o + i, s.toon(w + 24, 1, helder=2.6, dicht=1.2, stemmen=3, ontstem=12, los=.03), 0.55)
        if deel >= 2 or baas:
            for i, n, l in HAAK[m % 4]:
                s.zet('lead', o + i, s.toon(n - 12, l, helder=3.4, dicht=0.08, stemmen=3, ontstem=8, hou=0.9, att=0.02, los=0.1, glij=-2), 0.5)
                if deel == 3: s.zet('lead', o + i, s.toon(n, l, helder=3.4, dicht=0.08, stemmen=3, ontstem=10, hou=0.9, att=0.03, los=0.1), 0.18)
        if m % 8 == 7: s.zet('fx', o, s.oploop(16), 0.6)
    return s, s.meng({'drums': (.9, .04, 0, 0, 30), 'klap': (.36, .2, 0, 0, 300), 'hat': (.16, .03, 0, 0, 5000), 'bekken': (.16, .12, 0, 0, 2000), 'bas': (.72, 0, 0, .55, 28), 'klok': (.36, .3, .3, .15, 250), 'pad': (.26, .25, 0, .4, 180), 'stoot': (.36, .1, .08, .4, 120), 'lead': (.5, .25, .22, .2, 220), 'fx': (.16, .2, 0, .3, 300)}, .19 if baas else .17)

def turbo(baas=False):
    """Snelle elektro/synthwave: rollende bas, pompende akkoorden en een groot thema in C mineur."""
    s = Nummer(134, 16, seed=7); W = [36, 36, 32, 34, 36, 36, 29, 31] * 2
    akk = {36: [60, 63, 67], 32: [60, 63, 68], 34: [58, 62, 65], 29: [56, 60, 65], 31: [59, 62, 67]}
    HAAK = [[(0, 79, 3), (3, 75, 3), (6, 72, 2), (8, 74, 2), (10, 75, 4), (14, 74, 2)], [(0, 72, 6), (8, 67, 2), (10, 70, 2), (12, 72, 2), (14, 74, 2)], [(0, 75, 3), (3, 80, 3), (6, 79, 2), (8, 75, 6), (14, 74, 2)], [(0, 74, 3), (3, 77, 3), (6, 74, 2), (8, 70, 4), (12, 74, 2), (14, 77, 2)],
            [(0, 79, 3), (3, 75, 3), (6, 72, 2), (8, 79, 2), (10, 80, 4), (14, 79, 2)], [(0, 75, 6), (8, 72, 2), (10, 74, 2), (12, 75, 2), (14, 79, 2)], [(0, 80, 3), (3, 77, 3), (6, 72, 2), (8, 80, 4), (12, 84, 4)], [(0, 83, 6), (6, 79, 2), (8, 74, 4), (12, 71, 4)]]
    for m in range(16):
        o = m * 16; w = W[m]; ch = akk[w]; deel = m // 4; breuk = m % 8 == 7
        for i in (0, 4, 8, 12): s.slag(o + i, 1.0, laag=48, lang=0.26)
        if baas: s.slag(o + 14, 0.7, laag=48, lang=0.2)
        for i in (4, 12): s.zet('drums', o + i, s.snare(180, 0.26), 0.75); s.zet('klap', o + i, s.klap(), 0.75)
        if breuk:
            for i in range(8, 16): s.zet('drums', o + i, s.snare(200, .12), 0.25 + 0.05 * (i - 8))
        for i in range(16): s.zet('hat', o + i, s.hat(0.11 if i % 4 == 2 else 0.025), 0.9 if i % 4 == 2 else 0.42, 0.2)
        if m in (0, 8) or (baas and m % 4 == 0): s.zet('bekken', o, s.bekken(), 0.9)
        for i in range(16):
            if i % 4 == 0: continue
            n = w + (12 if i % 4 == 3 else 0); s.zet('bas', o + i, s.toon(n, 0.9, helder=0.9 + 0.5 * (deel % 2) + 0.7 * baas, dicht=2.4, stemmen=2, ontstem=5, hou=0.9, los=0.02), 0.95 if i % 2 == 0 else 0.7)
        arp = ch + [ch[0] + 12, ch[2], ch[1]]
        for i in range(16): s.zet('arp', o + i, s.toon(arp[i % 6] + 12, 0.8, helder=1.0 + 0.35 * (m % 4), dicht=5, vorm='blok', los=0.04), 0.42 if i % 3 == 0 else 0.25, 0.5 if i % 2 else -0.5)
        if deel or baas:
            for i, l in ((0, 3), (3, 3), (6, 4), (10, 3), (13, 3)):
                for n in ch: s.zet('zaag', o + i, s.toon(n, l * 0.92, helder=5, dicht=0.25, stemmen=5, ontstem=16, hou=0.9, att=0.006, los=0.05), 0.24)
        if deel >= 2 or baas:
            for i, n, l in HAAK[m % 8]:
                s.zet('lead', o + i, s.toon(n, l * .96, helder=4.5, dicht=0.08, stemmen=3, ontstem=9, hou=0.9, att=0.008, los=0.07, glij=-0.6), 0.5)
                s.zet('lead', o + i, s.toon(n - 12, l * .96, helder=1.6, dicht=0.2, vorm='blok', hou=0.9, att=0.008, los=0.07), 0.3)
        if breuk: s.zet('fx', o, s.oploop(16), 0.6)
    return s, s.meng({'drums': (.9, .05, 0, 0, 30), 'klap': (.32, .2, 0, 0, 300), 'hat': (.16, .03, 0, 0, 5000), 'bekken': (.16, .12, 0, 0, 2000), 'bas': (.62, 0, 0, .6, 34), 'arp': (.27, .15, .25, .45, 300), 'zaag': (.46, .18, 0, .75, 200), 'lead': (.52, .22, .22, .3, 250), 'fx': (.16, .2, 0, .4, 300)}, .19 if baas else .17)

def start():
    """Startscherm: rustige, zwoele versie van 'straat' met elektrische piano."""
    s = Nummer(92, 8, swing=0.18, seed=11); A = [(40, [55, 59, 62, 66]), (45, [55, 59, 61, 64]), (48, [55, 59, 64, 67]), (47, [54, 57, 62, 64])] * 2
    MEL = [[(4, 71, 2), (6, 74, 2), (8, 76, 5)], [(6, 74, 1), (7, 76, 1), (8, 73, 5)], [(4, 71, 2), (6, 74, 2), (8, 79, 4), (13, 76, 2)], [(0, 74, 5), (8, 69, 2), (10, 71, 5)]]
    def ep(n, l):
        t = np.arange(int((l * s.st + .25) * SR)) / SR; f = hz(n); return np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t * 5) * np.sin(2 * np.pi * f * t) + .35 * np.exp(-t * 14) * np.sin(2 * np.pi * f * 7 * t)) * np.exp(-t * 1.5) * np.minimum(1, t / .003) * np.clip((t[-1] - t) / .2, 0, 1)
    for m in range(8):
        o = m * 16; w, ch = A[m]
        for i in ((0, 7, 10) if m % 2 else (0, 10)): s.slag(o + i, .8, laag=46, lang=.24, tik=.2)
        for i in (4, 12): s.zet('drums', o + i, s.snare(185, .16, .7), .45)
        for i in range(0, 16, 2): s.zet('hat', o + i, s.hat(.03), .7 if i % 4 == 2 else .4, .25)
        for i, l in ((0, 6), (7, 3), (10, 5)):
            for j, n in enumerate(ch): s.zet('ep', o + i + j * .07, ep(n, l), .3 if i else .36, -.4 + j * .27)
        for i, n, l in ((0, 0, 5), (7, 0, 2), (10, 7, 2), (13, 10, 2)): s.zet('bas', o + i, s.toon(w - 12 + n, l, helder=.5, dicht=.8, hou=.75, los=.05), .9)
        if m >= 4:
            for i, n, l in MEL[m % 4]: s.zet('ep', o + i, ep(n, l), .5, .1)
    return s, s.meng({'drums': (.8, .08, 0, 0, 30), 'hat': (.1, .05, 0, 0, 5000), 'bas': (.6, 0, 0, .3, 34), 'ep': (.75, .22, .16, .2, 150)}, .13)

ALLES = {'start': lambda: start(), **{n + b: (lambda f=f, b=b: f(bool(b))) for n, f in (('straat', straat), ('nacht', nacht), ('turbo', turbo)) for b in ('', '-baas')}}
if __name__ == '__main__':
    for naam in sys.argv[1:] or ALLES: s, mix = ALLES[naam](); s.schrijf(naam, mix)
