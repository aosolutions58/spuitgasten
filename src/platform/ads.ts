/** Reclame: doet nu bewust niets. Vul later in met een native plug-in. */
export const ads = { available: false, async init() {}, async showInterstitial(): Promise<void> {}, async showRewarded(): Promise<boolean> { return false; } };
