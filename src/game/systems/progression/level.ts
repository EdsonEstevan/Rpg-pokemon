import type { MoveId, SpeciesId } from '../../types/pokemon';
import { getLevelUpMoves } from '@/data/firered/dexDB';

export const getLearnedMovesAtLevel = (speciesId: SpeciesId, level: number): MoveId[] => {
  return getLevelUpMoves(speciesId, level).map((entry) => entry.moveId);
};
