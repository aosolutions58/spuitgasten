/** App-levenscyclus: pauzeren bij wegklikken en de terugknop. Later te koppelen aan @capacitor/app. */
type Hooks = { onHide(): void; onShow(): void; onBack(): boolean };
export const app = {
  init(h: Hooks) {
    document.addEventListener('visibilitychange', () => (document.hidden ? h.onHide() : h.onShow()));
    window.addEventListener('pagehide', () => h.onHide()); window.addEventListener('blur', () => h.onHide()); window.addEventListener('focus', () => h.onShow());
    // De browser-terugknop werkt als de Android-terugknop: eerst sluiten/pauzeren, pas op het startscherm echt weg.
    const arm = () => history.pushState({ spel: 1 }, '');
    if (!history.state?.spel) arm();
    window.addEventListener('popstate', () => { if (h.onBack()) arm(); else history.back(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') h.onBack(); });
  },
  reducedMotion: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
};
