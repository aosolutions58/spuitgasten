export type GateDef =
  | { k: 'add'; v: number }
  | { k: 'mul'; v: number }
  | { k: 'rate'; v: number }
  | { k: 'power'; v: number }
  | { k: 'lock'; v: number; r: GateDef };
export type MobKind = 'vlam' | 'vonk' | 'groot' | 'olie' | 'vogel' | 'lasser' | 'sneeuwbal' | 'vat' | 'blok' | 'schuif' | 'spuwer';
export type ItemKind = 'kraan' | 'drone' | 'bewoner' | 'munt';
export type AttackKind = 'ball' | 'lane' | 'half' | 'minions' | 'volley' | 'sweep';

/** Eén regel in een leveldefinitie. z = afstand vanaf de start. */
export type LevelEvent =
  | { t: 'gates'; z: number; l: GateDef; r: GateDef; move?: number; swap?: number }
  | { t: 'mob'; z: number; x: number; k: MobKind; hp: number; dmg: number }
  | { t: 'item'; z: number; x: number; k: ItemKind; v?: number };
export interface LevelEnd {
  t: 'boss' | 'mini' | 'wave';
  hp: number;
  atk: AttackKind[];
  interval: number;
  kind?: number; // welke kleine baas (1-6)
  sway?: number; // zo ver beweegt de baas heen en weer
  mhp: number; // leven van hulpjes die de baas roept
}
export interface LevelDef {
  id: number;
  world: number;
  length: number;
  events: LevelEvent[];
  end: LevelEnd;
  stars: [number, number]; // ploeggrootte voor 2 en 3 sterren
}
export interface RunStats { crew: number; power: number; rate: number }

export interface Gate {
  id: number; z: number; l: GateDef; r: GateDef; move: number; swap: number;
  div: number; // scheiding tussen links en rechts
  acc: [number, number]; hit: [number, number]; done: boolean; flip: boolean; near: boolean;
}
export interface Mob {
  id: number; k: MobKind; x: number; z: number; px: number; pz: number; hp: number; max: number; dmg: number; r: number;
  hit: number; phase: number; awake: boolean; t: number; dead: boolean; hold: number; born: number;
}
export interface Item { id: number; k: ItemKind; v: number; x: number; z: number; done: boolean }
export interface Zone { id: number; k: 'ball' | 'lane' | 'half' | 'snow'; x: number; z: number; r: number; t: number; T: number; sx: number; sz: number; hit: number }
export interface Boss { hp: number; max: number; z: number; x: number; t: number; next: number; interval: number; atkI: number; hit: number; dead: boolean; deadT: number }

export type SimEvent =
  | { e: 'gatehit'; id: number; side: 0 | 1; x: number; z: number }
  | { e: 'gate'; id: number; side: 0 | 1; good: boolean; g: GateDef; x: number; z: number; from: number; to: number }
  | { e: 'unlock'; id: number; side: 0 | 1; x: number; z: number }
  | { e: 'lockfail'; id: number; side: 0 | 1; x: number; z: number }
  | { e: 'mobhit'; id: number; x: number; z: number; k: MobKind }
  | { e: 'mobdead'; id: number; x: number; z: number; k: MobKind; r: number }
  | { e: 'contact'; x: number; z: number; k: MobKind; n: number }
  | { e: 'lost'; n: number; x: number; z: number; slots: number[] }
  | { e: 'blast'; x: number; z: number; r: number }
  | { e: 'item'; k: ItemKind; v: number; x: number; z: number }
  | { e: 'warn'; z: Zone }
  | { e: 'land'; z: Zone; n: number }
  | { e: 'bossin' } | { e: 'bosshit'; x: number } | { e: 'bossdead' } | { e: 'enrage' }
  | { e: 'win' } | { e: 'lose' };
