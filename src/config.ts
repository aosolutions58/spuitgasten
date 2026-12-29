/** Alle balanswaarden van het spel op één plek. */
export const CFG = {
  step: 1 / 60,
  road: { half: 3.3 },
  view: 110, // zo ver vooruit staat alles al klaar, ruim achter de horizon
  pace: { gap: 30, run: 43, wave: 50, minGate: 0.06, maxGate: 0.17 }, // afstand tussen gebeurtenissen (m), looptijd (s), kleine tussenpoorten
  crew: {
    maxVisible: 60,
    speed: 14, // looptempo in meter per seconde
    brake: 9, // zo ver voor een baas remt de ploeg af (m)
    slot: 0.26, // straalgroei van de formatie
    steer: 38, // hoe strak de ploeg de vinger volgt (1/s)
    maxCount: 99999,
  },
  water: {
    maxStreams: 18,
    range: 23,
    rate: 5, // stralen per seconde per persoon
    power: 1, // schade per straal
    aim: 0.22, // kleine mikhulp in breedte
    gateGain: 0.2, // hoeveel een straal aan een poort toevoegt
  },
  gates: { lockPenalty: 0.25, rateBonus: 0.2, powerBonus: 0.25, thickness: 0.3 },
  mobs: {
    wake: 40, // afstand waarop monsters gaan bewegen
    vlam: { r: 0.42, speed: 1.6, chase: 1.1 },
    vonk: { r: 0.32, speed: 5.5, chase: 0.6 },
    groot: { r: 1.0, speed: 0.9, chase: 0.45 },
    olie: { r: 0.62, speed: 1.4, chase: 0.9 },
    vogel: { r: 0.6, speed: 3.6, chase: 0 },
    lasser: { r: 0.6, speed: 0, chase: 0.5, hover: 11, stay: 8, every: 1.9 },
    sneeuwbal: { r: 1.05, speed: 3.2, hit: 0.55 },
    vat: { r: 0.5, blast: 3.4, selfHit: 0.22 },
  },
  items: { hydrantTime: 6, hydrantMul: 2.2, droneTime: 11, droneShare: 0.4 },
  boss: {
    distance: 12.5,
    intro: 1.4,
    interval: 2.5, // tijd tussen aanvallen bij de start
    intervalMin: 0.75,
    ramp: 0.95, // elke aanval komt iets sneller
    warn: 1.25,
    ballR: 1.25,
    ballHit: 0.42,
    laneW: 0.95,
    laneHit: 0.5,
    halfHit: 0.45,
    enrageAfter: 26, // seconden; daarna neemt de schade toe
    heat: { after: 34, every: 0.8, share: 0.05 }, // te lang bezig: de hitte neemt steeds wat mannen mee
  },
  upgrades: {
    crew: { base: 30, grow: 1.38, max: 25, per: 1 },
    power: { base: 25, grow: 1.27, max: 40, per: 0.08 },
    rate: { base: 25, grow: 1.27, max: 40, per: 0.06 },
  },
  coins: { base: 42, perLevel: 7, boss: 1.6, star: 0.15, lose: 0.35, replay: 0.4 },
  /** Na een paar verliespartijen op hetzelfde level krijgt de speler ongemerkt wat hulp. */
  mercy: { after: 2, per: 0.1, max: 0.5 },
  feel: { hitstopBig: 0.08, intro: 0.95, fadeOut: 0.14, fadeIn: 0.24, slowmo: 0.28, slowmoTime: 1.5 },
  quality: { slowMs: 20, window: 2 },
};
export type UpgradeKind = 'crew' | 'power' | 'rate';
export const upgradeCost = (k: UpgradeKind, lvl: number) => Math.round((CFG.upgrades[k].base * Math.pow(CFG.upgrades[k].grow, lvl)) / 5) * 5;
