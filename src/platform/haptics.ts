/** Trillen. Later te vervangen door @capacitor/haptics. */
let on = true, last = 0;
const vib = (p: number | number[]) => { if (!on || !('vibrate' in navigator)) return; const n = performance.now(); if (n - last < 60) return; last = n; try { navigator.vibrate(p); } catch { /* niet toegestaan */ } };
export const haptics = { enable(v: boolean) { on = v; }, light: () => vib(10), medium: () => vib(24), heavy: () => vib([40, 30, 60]), success: () => vib([20, 40, 20, 40, 60]) };
