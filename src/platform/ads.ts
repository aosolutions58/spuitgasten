/**
 * Reclame. Doet nu niets: `available` staat uit en dan zijn alle filmpjesknoppen verborgen.
 * Later: vul init() en showRewarded() met de native plug-in en zet available aan zodra er een filmpje klaarstaat.
 * De plekken in het spel zijn er al: 'hart' (+1 hartje), 'verder' (doorgaan na verlies) en 'dubbel' (winst keer twee).
 * Met ?reclame=test achter het adres kun je de knoppen vast proberen, zonder echt filmpje.
 */
export type AdSpot = 'hart' | 'verder' | 'dubbel';
const test = typeof location !== 'undefined' && new URLSearchParams(location.search).get('reclame') === 'test';
export const ads = {
  available: test,
  async init() {},
  async showInterstitial(): Promise<void> {},
  /** true = helemaal bekeken, dan pas krijgt de speler de beloning */
  async showRewarded(_spot: AdSpot): Promise<boolean> { if (!test) return false; await new Promise((r) => setTimeout(r, 900)); return true; },
};
