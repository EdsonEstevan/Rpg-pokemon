import type { NatureId, StatSpread, Stats } from '../types/pokemon';

export type NatureStat = 'attack' | 'defense' | 'specialAttack' | 'specialDefense' | 'speed';

interface NatureInfo {
  id: NatureId;
  name: string;
  up?: NatureStat;
  down?: NatureStat;
}

const natureTable: Record<NatureId, NatureInfo> = {
  hardy: { id: 'hardy', name: 'Hardy' },
  lonely: { id: 'lonely', name: 'Lonely', up: 'attack', down: 'defense' },
  brave: { id: 'brave', name: 'Brave', up: 'attack', down: 'speed' },
  adamant: { id: 'adamant', name: 'Adamant', up: 'attack', down: 'specialAttack' },
  naughty: { id: 'naughty', name: 'Naughty', up: 'attack', down: 'specialDefense' },
  bold: { id: 'bold', name: 'Bold', up: 'defense', down: 'attack' },
  docile: { id: 'docile', name: 'Docile' },
  relaxed: { id: 'relaxed', name: 'Relaxed', up: 'defense', down: 'speed' },
  impish: { id: 'impish', name: 'Impish', up: 'defense', down: 'specialAttack' },
  lax: { id: 'lax', name: 'Lax', up: 'defense', down: 'specialDefense' },
  timid: { id: 'timid', name: 'Timid', up: 'speed', down: 'attack' },
  hasty: { id: 'hasty', name: 'Hasty', up: 'speed', down: 'defense' },
  serious: { id: 'serious', name: 'Serious' },
  jolly: { id: 'jolly', name: 'Jolly', up: 'speed', down: 'specialAttack' },
  naive: { id: 'naive', name: 'Naive', up: 'speed', down: 'specialDefense' },
  modest: { id: 'modest', name: 'Modest', up: 'specialAttack', down: 'attack' },
  mild: { id: 'mild', name: 'Mild', up: 'specialAttack', down: 'defense' },
  quiet: { id: 'quiet', name: 'Quiet', up: 'specialAttack', down: 'speed' },
  bashful: { id: 'bashful', name: 'Bashful' },
  rash: { id: 'rash', name: 'Rash', up: 'specialAttack', down: 'specialDefense' },
  calm: { id: 'calm', name: 'Calm', up: 'specialDefense', down: 'attack' },
  gentle: { id: 'gentle', name: 'Gentle', up: 'specialDefense', down: 'defense' },
  sassy: { id: 'sassy', name: 'Sassy', up: 'specialDefense', down: 'speed' },
  careful: { id: 'careful', name: 'Careful', up: 'specialDefense', down: 'specialAttack' },
  quirky: { id: 'quirky', name: 'Quirky' },
};

export const defaultNatureId: NatureId = 'serious';

const rollIv = (): number => Math.floor(Math.random() * 32);

export const rollIvs = (): StatSpread => ({
  hp: rollIv(),
  atk: rollIv(),
  def: rollIv(),
  spa: rollIv(),
  spd: rollIv(),
  spe: rollIv(),
});

export const rollNatureId = (): NatureId => {
  const entries = Object.values(natureTable);
  const index = Math.floor(Math.random() * entries.length);
  return entries[index]?.id ?? defaultNatureId;
};

export const zeroEvs: StatSpread = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

export const normalizeStatSpread = (spread?: Partial<StatSpread> | null, fallback = 0): StatSpread => ({
  hp: spread?.hp ?? fallback,
  atk: spread?.atk ?? fallback,
  def: spread?.def ?? fallback,
  spa: spread?.spa ?? fallback,
  spd: spread?.spd ?? fallback,
  spe: spread?.spe ?? fallback,
});

export const normalizeNatureId = (natureId?: NatureId | null): NatureId =>
  natureId && natureTable[natureId] ? natureId : defaultNatureId;

export const resolveGenetics = (pokemon?: { ivs?: StatSpread | null; evs?: StatSpread | null; natureId?: NatureId | null }) => ({
  ivs: normalizeStatSpread(pokemon?.ivs, 0),
  evs: normalizeStatSpread(pokemon?.evs, 0),
  natureId: normalizeNatureId(pokemon?.natureId),
});

const natureModifier = (natureId: NatureId, stat: NatureStat): number => {
  const nature = natureTable[natureId] ?? natureTable[defaultNatureId];
  if (nature.up === stat && nature.down === stat) {
    return 1;
  }
  if (nature.up === stat) {
    return 1.1;
  }
  if (nature.down === stat) {
    return 0.9;
  }
  return 1;
};

const calculateHpStat = (baseHp: number, level: number, iv: number, ev: number): number => {
  return Math.floor(((2 * baseHp + iv + Math.floor(ev / 4)) * level) / 100 + level + 10);
};

const calculateOtherStat = (
  baseStat: number,
  level: number,
  iv: number,
  ev: number,
  natureId: NatureId,
  stat: NatureStat,
): number => {
  const baseValue = Math.floor(((2 * baseStat + iv + Math.floor(ev / 4)) * level) / 100 + 5);
  const mod = natureModifier(natureId, stat);
  return Math.floor(baseValue * mod);
};

export const calcStatsGen3 = (
  baseStats: Stats,
  level: number,
  ivs: StatSpread,
  evs: StatSpread,
  natureId: NatureId,
): Stats => {
  const normalizedNature = normalizeNatureId(natureId);
  const iv = normalizeStatSpread(ivs, 0);
  const ev = normalizeStatSpread(evs, 0);

  return {
    hp: calculateHpStat(baseStats.hp, level, iv.hp, ev.hp),
    attack: calculateOtherStat(baseStats.attack, level, iv.atk, ev.atk, normalizedNature, 'attack'),
    defense: calculateOtherStat(baseStats.defense, level, iv.def, ev.def, normalizedNature, 'defense'),
    specialAttack: calculateOtherStat(
      baseStats.specialAttack,
      level,
      iv.spa,
      ev.spa,
      normalizedNature,
      'specialAttack',
    ),
    specialDefense: calculateOtherStat(
      baseStats.specialDefense,
      level,
      iv.spd,
      ev.spd,
      normalizedNature,
      'specialDefense',
    ),
    speed: calculateOtherStat(baseStats.speed, level, iv.spe, ev.spe, normalizedNature, 'speed'),
  };
};

export const getNatureName = (natureId: NatureId): string => {
  const nature = natureTable[normalizeNatureId(natureId)];
  return nature.name;
};

export const natureList = Object.values(natureTable);
