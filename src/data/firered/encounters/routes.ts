import type { SpeciesId } from '@/game/types/pokemon';

export interface RouteEncounterSlot {
  speciesId: SpeciesId;
  weight: number;
}

export interface RouteEncounterTable {
  id: string;
  chance: number; // 0-1 per action
  minLevel: number;
  maxLevel: number;
  slots: RouteEncounterSlot[];
}

export const routeEncounters: Record<string, RouteEncounterTable> = {
  route1: {
    id: 'route1',
    chance: 0.3,
    minLevel: 2,
    maxLevel: 4,
    slots: [
      { speciesId: 16, weight: 60 }, // Pidgey
      { speciesId: 19, weight: 40 }, // Rattata
    ],
  },
  viridian_forest: {
    id: 'viridian_forest',
    chance: 0.35,
    minLevel: 3,
    maxLevel: 6,
    slots: [
      { speciesId: 10, weight: 50 },
      { speciesId: 13, weight: 50 },
    ],
  },
};
