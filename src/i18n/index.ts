import { nl, type TextKey } from './nl';
const LANGS: Record<string, Record<TextKey, string>> = { nl };
let cur = LANGS.nl;
export const setLang = (l: string) => { cur = LANGS[l] ?? LANGS.nl; };
export const t = (k: TextKey, v?: Record<string, string | number>) => { let s = cur[k] ?? k; if (v) for (const a in v) s = s.replace(`{${a}}`, String(v[a])); return s; };
export type TextKeyX = TextKey;
