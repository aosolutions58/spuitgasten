/** Opslag. Later te vervangen door bijvoorbeeld @capacitor/preferences. */
const KEY = 'spuitgasten.v1';
export const storage = {
  load<T extends object>(fallback: T): T { try { const s = localStorage.getItem(KEY); return s ? { ...fallback, ...JSON.parse(s) } : { ...fallback }; } catch { return { ...fallback }; } },
  save(data: object) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* privémodus of vol: spel gaat door zonder bewaren */ } },
};
