/**
 * Bouwtekeningen van de 50 levels. Eén tekenreeks per level, van start naar finish.
 *
 * Poorten: a = twee keer plus | n = min of plus | N = twee keer min | m = x2 of plus | t = x3 of min | d = x2 of x3 (met slot)
 *          p = waterdruk of plus | r = pomp of plus | q = druk of pomp | k = slot met x2 | K = slot met x3 | L = slot met grote plus
 *          achtervoegsel ~ = bewegend, ! = wisselt van waarde
 * Monsters: v = vlam, s = vonk, g = groot, o = oliemonster, f = vuurvogel, h = lasvlam, b = sneeuwbal, x = explosief vat, c = vuurkanon dat schiet
 *          getal = aantal, daarna opstelling: /i rij /v punt /l links /r rechts /b blok /z zigzag /c kring
 * Bonus:   H = brandkraan, D = blusdrone (met /l /r /m)
 * Extra's (vaste volgorde per level, zie extras() in levels.ts): W = wegversperring, S = schuivende kar, P = bewoners redden, C = munten
 * +        zet dingen op dezelfde plek
 * Einde:   na de streep: 'golf', 'mini' of 'baas' en de aanvallen (B bal, V salvo, L baan, H halve weg, M hulpjes, S vuurgolf)
 */
export const BLUEPRINTS: string[] = [
  // Wereld 1: stad bij zonsondergang
  'a v3/i a~ v4/z m c1/r+v3/i a v6/b | golf',
  'a v4/l n~ c1/l+v3/i m v6/v a~ s5/i m! c2+v4/b | golf',
  'a~ v5/v m g1 n c2 a! g1+v4/i m~ v6/b | mini B',
  'a s4/i k c1/r+v5/b n~ s6/z m g1+s4/i a! v8/v | golf',
  'n v5/i r~ c2+v4/i a g1 k s6/z m! v5/r+v5/l a | mini B',
  'a~ f2 p c1/l+v6/b N s5/i m~ g1+v6/i r f3 | golf',
  'm! v5/l+v5/r n~ g2 k c2+v6/v a s8/z t~ v8/b | mini BB',
  'a x1+v6/c n~ c2+v4/i m x1+v8/c r~ g1+x1 a f3 | golf',
  'n! s6/z k c1/r+g1+v6/i p~ x2+v8/c m v8/v N c2+g1 a~ s8/b | mini BV',
  'a~ c2+v6/v m g1+v4/i n! x1+v6/c k s6/z q c3 m~ v8/b | baas B B V M',
  // Wereld 2: haven
  'a o2/i m c1+v4/b a o3/v r v8/z m | golf',
  'a~ c1+v4/i n~ o3/i m g1 a~ v8/b k | mini B',
  'n H/m v10/b m o3/v a~ g2 p v8/z+o1 | golf',
  'a x1+o3/c k c1+v6/v t s8/z H/l g2+v4/i m~ o3/i | mini BL',
  'm o2/i a v6/l+v6/r r~ s8/b n o4/v a | golf',
  'N~ g1+o2/i m x2+v8/c k H/r g2+o2/i a v9/z q | mini BV',
  'a s8/z L o4/i n~ g1+x1 m c1+v8/b t o3/v | golf',
  'r c1+v4/v+x1 K o3/v a~ H/m g3/i m s10/z n~ | mini LB',
  'n o3/i p v8/l+v8/r t~ g2+x1 k o4/b N s8/b a | mini VL',
  'm g1+v5/i a~ o4/v k x2+v8/c q H/m g2+o3/i m~ c1+v8/b n | baas B S V L M',
  // Wereld 3: besneeuwd dorp
  'a b1/l v6/r m b1/r v6/l a g1 n b2/z c1+v6/b | golf',
  'm! v6/v a b2/z k s8/z n g2 a! v8/i | mini B',
  'a D/m c1+v8/b m b1/m o2/i t! g1+v6/i a b2/z r | golf',
  'n b1/r g1 k! v8/c+x1 m b2/z D/l g3/i a v8/z | mini BL',
  'a! s10/z r b3/z a v6/l+v6/r m g2 N! | golf',
  'q b1/m c2+v6/v L g1+b1/l m~ s8/b n! H/r o4/i a b2/z | mini VB',
  't x2+v9/c a! b2/z g2+v4/i k c2+v8/b D/m p o4/v m | golf',
  'n~ b1/l+v5/r m s10/z a! g2+b1/m K v8/c+x1 r b3/z o3/i | mini LL',
  'a b2/z N! g1+v6/i m~ D/r g3/v k! s10/b q b2/z c2+v8/b | mini VBL',
  'm b1/m c2+v6/b n! g2+v4/i k b3/z a~ H/l g2+o3/i t! b2/z v8/v | baas L B H M L',
  // Wereld 4: bosbrand
  'a f2 m v8/b a f3 n g1+v5/i r f4 | golf',
  'a! f3+v5/i k g2 m~ x2+v9/c a f4 p v8/z | mini B',
  'n f3 r H/m c2+v10/b m! o3/v+f2 K g2 a f5 | golf',
  'm x1+f3 a~ g2+v4/i N f4 k v10/c+x1 q D/m g3/i | mini VB',
  'a s10/z t! f3+o2/i a g3/v m~ f5 n v8/l+v8/r | golf',
  'r f4 L! c2+v8/b m g2+f2 a~ x2+o4/c p H/l f6 | mini HB',
  'n! o4/i m~ f4+s6/z k x1+g2 a D/r v12/b t f5 | golf',
  'q g2+f2 a! c3+v8/v K~ f5 m s12/z n o4/b+f2 | mini HV',
  'N f4+v6/i p! x3+v10/c m~ g3/i k f6 a! H/m o5/v r | mini HVL',
  'm f4 n~ g2+v6/i k! D/m f5+o2/i a x2+v10/c t~ g3/v q f6 | baas H V S M H',
  // Wereld 5: industrie bij nacht
  'a h1 m c3+v6/b a h1+v4/i n g2 r h2 | golf',
  'a~ h1+x1 k! c3+v8/v m h2 p f4 a! g2+o2/i | mini BL',
  'm H/m h2+v6/i n! s12/z K h1+g1 a~ x2+v10/c r | golf',
  'n~ o4/v+h1 t! g2 q b2/z h2 m~ c3+v10/b L f5 | mini VHB',
  'a! s10/b m x2+o4/c a~ h2+g1 N! D/l c3+v10/b k h3 | golf',
  'r h2+f2 k~ b3/z g3/i m! v10/l+v10/r n~ H/r h2+o3/i p | mini LVH',
  't~ h1+s8/z a! x3+v10/c L g3/v m~ h3 q f6 a | golf',
  'K! h2 n~ o5/b m g2+f3 a! D/m h3+v6/i N~ s14/z r | mini HVB',
  'q b3/z h2 k~ x2+g2+v6/i m! f6 a~ h3 t! H/m g3/v+o2/i | mini VLHB',
  'm~ h2+v6/i k! g2+o3/i a~ x3+v12/c D/m h3 t! f6+s6/z q H/l g4/z m~ | baas V S H B M L',
];
