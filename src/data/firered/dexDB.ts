import speciesJson from './generated/species.json';
import learnsetsJson from './generated/learnsets.json';
import levelEvolutionsJson from './generated/level-evolutions.json';
import itemEvolutionsJson from './generated/evolutions.json';
import machinesJson from './generated/machines.json';
import tmhmCompatJson from './generated/tmhm_compat.json';
import { fireRedSpecies as manualSpecies } from './pokemon/species';
import { fireRedMoves } from './moves/moves';
import { fireRedLearnsets as manualLearnsets } from './pokemon/learnsets';
import { fireRedEvolutions as manualEvolutions } from './pokemon/evolutions';
import {
  manualItemEvolutions,
  type EvolutionMap,
  type EvolutionRule,
  type ItemEvolutionRule,
} from './pokemon/itemEvolutions';
import { MOVE_CONTACT } from './moveContactOverlay';
import { MOVE_VOLATILES } from './moveVolatileOverlay';
import type { MoveData, MoveId, PokemonLearnset, PokemonSpecies, SpeciesId } from '../../game/types/pokemon';
import type { MachineDef, MachineId, SpeciesMachineCompatibility } from '../../game/types/machines';

export const TRADE_EVOLUTION_LEVEL = 37;

type LevelUpEvolutionRule = {
  trigger: 'level-up';
  minLevel: number;
  to: SpeciesId;
  convertedFromTrade?: boolean;
};

const normalizeAbilities = (species: PokemonSpecies): PokemonSpecies => ({
  ...species,
  abilities: species.abilities
    ?.filter((a) => !a.isHidden)
    .filter((a) => a.slot === 1 || a.slot === 2)
    .map((a) => ({ ...a, isHidden: false })),
});

const speciesSource = (Array.isArray(speciesJson) && speciesJson.length ? speciesJson : manualSpecies) as PokemonSpecies[];
const speciesData: PokemonSpecies[] = speciesSource.map(normalizeAbilities);

const movesData: MoveData[] = fireRedMoves.map((m) => ({
  ...m,
  makesContact: MOVE_CONTACT[m.id] ?? false,
  volatiles: MOVE_VOLATILES[m.id] ?? null,
}));

const learnsetsData: PokemonLearnset[] = (Array.isArray(learnsetsJson) && learnsetsJson.length
  ? learnsetsJson
  : manualLearnsets) as PokemonLearnset[];

const machinesDataObj: Record<MachineId, MachineDef> =
  machinesJson && !Array.isArray(machinesJson) ? (machinesJson as Record<MachineId, MachineDef>) : {};
const machinesData: MachineDef[] = Array.isArray(machinesJson)
  ? (machinesJson as MachineDef[])
  : Object.values(machinesDataObj);

const tmhmCompatSource: Record<string, SpeciesMachineCompatibility> =
  tmhmCompatJson && !Array.isArray(tmhmCompatJson) && typeof tmhmCompatJson === 'object'
    ? (tmhmCompatJson as Record<string, SpeciesMachineCompatibility>)
    : {};

const evolutionsData = (Array.isArray(levelEvolutionsJson) && levelEvolutionsJson.length
  ? levelEvolutionsJson
  : manualEvolutions) as {
  from: SpeciesId;
  to: SpeciesId;
  level: number;
}[];

const evolutionRulesData: EvolutionMap =
  itemEvolutionsJson && !Array.isArray(itemEvolutionsJson) && Object.keys(itemEvolutionsJson).length
    ? (itemEvolutionsJson as EvolutionMap)
    : manualItemEvolutions;

const speciesById = new Map<SpeciesId, PokemonSpecies>(speciesData.map((s) => [s.id, s]));
const movesById = new Map<MoveId, MoveData>(movesData.map((m) => [m.id, m]));
const learnsetsBySpecies = new Map<SpeciesId, PokemonLearnset['moves']>(
  learnsetsData.map((entry) => [entry.speciesId, entry.moves.sort((a, b) => a.level - b.level)]),
);
const machinesById = new Map<MachineId, MachineDef>(machinesData.map((m) => [m.itemId, m]));

const tmhmCompatBySpeciesId = new Map<SpeciesId, SpeciesMachineCompatibility>();
speciesData.forEach((spec) => {
  const compat = tmhmCompatSource[spec.name];
  if (compat) {
    tmhmCompatBySpeciesId.set(spec.id, compat);
  }
});
const levelUpEvolutionsByFrom = new Map<SpeciesId, LevelUpEvolutionRule[]>();
for (const evo of evolutionsData) {
  const list = levelUpEvolutionsByFrom.get(evo.from) ?? [];
  list.push({ trigger: 'level-up', minLevel: evo.level, to: evo.to });
  levelUpEvolutionsByFrom.set(evo.from, list);
}

const itemEvolutionsByFrom = new Map<SpeciesId, ItemEvolutionRule[]>();
Object.entries(evolutionRulesData).forEach(([fromStr, rules]) => {
  const from = Number(fromStr) as SpeciesId;
  const levelRules: LevelUpEvolutionRule[] = levelUpEvolutionsByFrom.get(from) ?? [];
  const itemRules: ItemEvolutionRule[] = [];

  rules.forEach((rule: EvolutionRule) => {
    if (rule.trigger === 'trade') {
      levelRules.push({ trigger: 'level-up', minLevel: TRADE_EVOLUTION_LEVEL, to: rule.to, convertedFromTrade: true });
    }

    if (rule.trigger === 'use-item') {
      itemRules.push(rule);
    }
  });

  if (levelRules.length) {
    levelUpEvolutionsByFrom.set(
      from,
      [...levelRules].sort((a, b) => a.minLevel - b.minLevel),
    );
  }

  if (itemRules.length) {
    itemEvolutionsByFrom.set(from, itemRules);
  }
});

export const getSpecies = (id: SpeciesId): PokemonSpecies | undefined => speciesById.get(id);

export const getMove = (id: MoveId): MoveData | undefined => movesById.get(id);
export const allMoves = movesData;
export const allSpecies = speciesData;
export const allMachines = machinesData;
export const getMachine = (id: MachineId): MachineDef | undefined => machinesById.get(id);

export const getMachineCompatibility = (speciesId: SpeciesId): SpeciesMachineCompatibility => {
  return tmhmCompatBySpeciesId.get(speciesId) ?? { tm: [], hm: [] };
};

export const getLevelUpMoves = (speciesId: SpeciesId, level: number) => {
  const moves = learnsetsBySpecies.get(speciesId) ?? [];
  return moves.filter((m) => m.level === level);
};

export const getMovesUpToLevel = (speciesId: SpeciesId, level: number) => {
  const moves = learnsetsBySpecies.get(speciesId) ?? [];
  return moves.filter((m) => m.level <= level).sort((a, b) => a.level - b.level);
};

export const getLevelEvolution = (speciesId: SpeciesId, level: number): SpeciesId | null => {
  const list = levelUpEvolutionsByFrom.get(speciesId) ?? [];
  const evo = list.find((entry) => level >= entry.minLevel);
  return evo ? evo.to : null;
};

export const getEffectiveLevelEvolutions = (speciesId: SpeciesId): LevelUpEvolutionRule[] => {
  return levelUpEvolutionsByFrom.get(speciesId) ?? [];
};

export const getItemEvolutions = (speciesId: SpeciesId): ItemEvolutionRule[] => {
  return itemEvolutionsByFrom.get(speciesId) ?? [];
};

export const getItemEvolutionTarget = (speciesId: SpeciesId, itemId: string): SpeciesId | null => {
  const rules = itemEvolutionsByFrom.get(speciesId) ?? [];
  const rule = rules.find((r) => r.itemId === itemId);
  return rule ? rule.to : null;
};
