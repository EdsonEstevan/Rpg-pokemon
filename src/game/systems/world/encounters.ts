import type { LocationId } from '../../engine/gameState';
import { routeEncounters } from '@/data/firered/encounters/routes';

export interface WildEncounterResult {
  enemySpeciesId: number;
  enemyLevel: number;
}

const pickWeighted = <T extends { weight: number }>(items: T[]): T | null => {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  if (total <= 0) {
    return null;
  }
  let roll = Math.random() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) {
      return item;
    }
  }
  return items[items.length - 1] ?? null;
};

export const rollWildEncounter = (locationId: LocationId): WildEncounterResult | null => {
  const table = routeEncounters[locationId];
  if (!table) {
    return null;
  }

  if (Math.random() > table.chance) {
    return null;
  }

  const slot = pickWeighted(table.slots);
  if (!slot) {
    return null;
  }

  const levelRange = table.maxLevel - table.minLevel;
  const level = table.minLevel + Math.floor(Math.random() * (levelRange + 1));

  return {
    enemySpeciesId: slot.speciesId,
    enemyLevel: level,
  };
};
