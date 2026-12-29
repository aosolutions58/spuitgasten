/** Alle balanswaarden van het spel op één plek. */
export const CFG = {
  step: 1 / 60,
  road: { half: 3.3 },
  view: 110, // zo ver vooruit staat alles al klaar, ruim achter de horizon
  pace: { gap: 30, run: 40, wave: 46, minGate: 0.06, maxGate: 0.17 }, // afstand tussen gebeurtenissen (m), looptijd (s), kleine tussenpoorten
  crew: {
    maxVisible: 60,
    speed: 18, // looptempo in meter per seconde
    brake: 11, // zo ver voor een baas remt de ploeg af (m)
    slot: 0.26, // straalgroei van de formatie
    steer: 38, // hoe strak de ploeg de vinger volgt (1/s)
    maxCount: 99999,
  },
  water: {
    maxStreams: 18,
    range: 26,
    rate: 5, // stralen per seconde per persoon
    power: 1, // schade per straal
    aim: 0.22, // kleine mikhulp in breedte
    gateGain: 0.2, // hoeveel een straal aan een poort toevoegt
  },
  gates: { lockPenalty: 0.25, rateBonus: 0.2, powerBonus: 0.25, thickness: 0.3 },
  mobs: {
    wake: 46, // afstand waarop monsters gaan bewegen
    vlam: { r: 0.42, speed: 1.6, chase: 1.1 },
    vonk: { r: 0.32, speed: 5.5, chase: 0.6 },
    groot: { r: 1.0, speed: 0.9, chase: 0.45 },
    olie: { r: 0.62, speed: 1.4, chase: 0.9 },
    vogel: { r: 0.6, speed: 3.6, chase: 0 },
    lasser: { r: 0.6, speed: 0, chase: 0.5, hover: 11, stay: 8, every: 1.9 },
    sneeuwbal: { r: 1.05, speed: 3.2, hit: 0.55 },
    blok: { r: 1.05, hit: 0.5 },
    schuif: { r: 0.95, hit: 0.5, reach: 2.1, pace: 1.35 },
    spuwer: { r: 0.62, every: 1.15, from: 52, until: 9, hit: 0.24 }, // vuurkanon: schiet zolang je dichterbij komt
    vat: { r: 0.5, blast: 3.4, selfHit: 0.22 },
  },
  items: { hydrantTime: 6, hydrantMul: 2.2, droneTime: 11, droneShare: 0.4 },
  /** Levens: zelfde regels als Festival Jam. Prijs per hartje loopt mee met het level. */
  hearts: { max: 5, minutes: 20, price: 60, perLevel: 3, free: 30 },
  again: { price: 100, perLevel: 5, share: 0.5 }, // één keer per poging doorgaan na verlies
  boss: {
    width: 1.9, sweepHit: 0.3,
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
  coins: { base: 42, perLevel: 7, boss: 1.6, star: 0.15, lose: 0.35, pick: 1, replay: 0.4 },
  /** Na een paar verliespartijen op hetzelfde level krijgt de speler ongemerkt wat hulp. */
  mercy: { after: 1, per: 0.12, max: 0.6 },
  feel: { hitstopBig: 0.08, intro: 0.75, fadeOut: 0.14, fadeIn: 0.24, slowmo: 0.28, slowmoTime: 1.5 },
  quality: { slowMs: 20, window: 2 },
};
export type UpgradeKind = 'crew' | 'power' | 'rate';
export const upgradeCost = (k: UpgradeKind, lvl: number) => Math.round((CFG.upgrades[k].base * Math.pow(CFG.upgrades[k].grow, lvl)) / 5) * 5;
