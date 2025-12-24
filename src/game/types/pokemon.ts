export type SpeciesId = number;

export type MoveId = string;

export interface MoveSlot {
  id: MoveId;
  currentPp: number;
  maxPp: number;
}

export type PokemonGender = 'm' | 'f' | 'u';

export type TypeName =
  | 'normal'
  | 'fire'
  | 'water'
  | 'grass'
  | 'electric'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'typeless';

export interface Stats {
  hp: number;
  attack: number;
  defense: number;
  specialAttack: number;
  specialDefense: number;
  speed: number;
}

export type AbilitySlot = 1 | 2;

export interface PokemonAbility {
  abilityId: string;
  slot: AbilitySlot;
  isHidden?: boolean;
}

export interface StatSpread {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export type NatureId =
  | 'hardy'
  | 'lonely'
  | 'brave'
  | 'adamant'
  | 'naughty'
  | 'bold'
  | 'docile'
  | 'relaxed'
  | 'impish'
  | 'lax'
  | 'timid'
  | 'hasty'
  | 'serious'
  | 'jolly'
  | 'naive'
  | 'modest'
  | 'mild'
  | 'quiet'
  | 'bashful'
  | 'rash'
  | 'calm'
  | 'gentle'
  | 'sassy'
  | 'careful'
  | 'quirky';

export interface PokemonSpecies {
  id: SpeciesId;
  name: string;
  types: TypeName[];
  baseStats: Stats;
  catchRate?: number;
  abilities?: PokemonAbility[];
  gender?: PokemonGender;
}

export interface LearnsetMove {
  level: number;
  moveId: MoveId;
}

export interface PokemonLearnset {
  speciesId: SpeciesId;
  moves: LearnsetMove[];
}

export type StatusName = 'none' | 'poison' | 'burn' | 'paralysis' | 'sleep' | 'freeze';

export type MoveEffect =
  | {
      kind: 'leechSeed';
    }
  | {
      kind: 'stage';
      stat: 'atk' | 'def' | 'spAtk' | 'spDef' | 'speed' | 'accuracy' | 'evasion';
      delta: number;
      target: 'self' | 'opponent';
    };

export interface MoveData {
  id: MoveId;
  name: string;
  type: TypeName;
  category: 'physical' | 'special' | 'status';
  power?: number;
  accuracy?: number;
  pp?: number;
  status?: StatusName;
  statusChance?: number; // 0-1
  statusTurns?: number; // used for sleep duration when applied
  effect?: MoveEffect;
  critStageBonus?: number;
  makesContact?: boolean;
  alwaysHits?: boolean;
  ignoreTypeChart?: boolean;
  recoilFraction?: number;
  volatiles?: unknown | null;
}

export interface PartyPokemon {
  id: string;
  speciesId: SpeciesId;
  speciesName: string;
  level: number;
  currentHp: number;
  maxHp: number;
  moves: MoveSlot[];
  xp: number;
  status: StatusName;
  statusTurns?: number;
  ivs: StatSpread;
  evs: StatSpread;
  natureId: NatureId;
  abilityId: string;
  abilitySlot: AbilitySlot;
  gender?: PokemonGender;
}
