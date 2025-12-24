import type { PartyPokemon } from '../../types/pokemon';
import { getSpecies } from '@/data/firered/dexDB';
import { calcStatsGen3, resolveGenetics } from '../../core/statsGen3';

export const xpForNextLevel = (level: number): number => level * level + 10;

export function grantXp(pokemon: PartyPokemon, amount: number): PartyPokemon {
  const species = getSpecies(pokemon.speciesId);
  let xp = pokemon.xp + amount;
  let level = pokemon.level;
  let currentHp = pokemon.currentHp;
  let maxHp = pokemon.maxHp;

  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    if (species) {
      const genetics = resolveGenetics(pokemon);
      const stats = calcStatsGen3(species.baseStats, level, genetics.ivs, genetics.evs, genetics.natureId);
      maxHp = stats.hp;
      currentHp = maxHp;
    }
  }

  return {
    ...pokemon,
    xp,
    level,
    currentHp,
    maxHp,
  };
}
