import type { SpeciesId } from '../types/pokemon';

export type EncounterMethod =
  | 'grass'
  | 'cave'
  | 'water'
  | 'fish_old'
  | 'fish_good'
  | 'fish_super';

export type EncounterSlot = {
  speciesId: SpeciesId;
  minLevel: number;
  maxLevel: number;
  weight: number;
};

export type EncounterTable = {
  method: EncounterMethod;
  slots: EncounterSlot[];
  biteRate?: number; // only for fishing
};

export type EncounterZone = {
  id: string;
  name: string;
  tables: Partial<Record<EncounterMethod, EncounterTable>>;
};
