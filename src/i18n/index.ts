import { en } from './en';
import { nl, type TextKey, type Texts } from './nl';
import { tr } from './tr';

const LANGS: Record<string, Texts> = { nl, en, tr };
/** Eerste taal van het toestel die het spel kent, anders Engels. Met ?taal=tr kun je een taal uitproberen. */
function kies() {
  const wens = [new URLSearchParams(location.search).get('taal') ?? '', ...(navigator.languages?.length ? navigator.languages : [navigator.language ?? ''])];
  return wens.map((l) => l.toLowerCase().split(/[-_]/)[0]).find((l) => Object.hasOwn(LANGS, l)) ?? 'en';
}
export const lang = kies();
const cur = LANGS[lang];
export const t = (k: TextKey, v?: Record<string, string | number>) => { let s = cur[k] ?? k; if (v) for (const a in v) s = s.replace(`{${a}}`, String(v[a])); return s; };
export type TextKeyX = TextKey;
