import type { AbilitySlot, PokemonAbility, SpeciesId } from '../types/pokemon';
import { getSpecies } from '@/data/firered/dexDB';

const DEFAULT_ABILITY_ID = 'unknown-ability';

export const normalizeAbilities = (abilities?: PokemonAbility[] | null): PokemonAbility[] => {
  if (!abilities) return [];
  return abilities
    .filter((a) => !a.isHidden)
    .map((a) => ({ abilityId: a.abilityId, slot: a.slot as AbilitySlot, isHidden: a.isHidden ?? false }))
    .filter((a) => a.slot === 1 || a.slot === 2)
    .sort((a, b) => a.slot - b.slot);
};

export const pickAbilityForSpecies = (
  speciesId: SpeciesId,
  rng: () => number = Math.random,
  preferredSlot?: AbilitySlot,
): { abilityId: string; abilitySlot: AbilitySlot } => {
  const species = getSpecies(speciesId);
  const abilities = normalizeAbilities(species?.abilities);

  if (!abilities.length) {
    return { abilityId: DEFAULT_ABILITY_ID, abilitySlot: 1 };
  }

  const preferred = preferredSlot ? abilities.find((a) => a.slot === preferredSlot) : null;
  if (preferred) {
    return { abilityId: preferred.abilityId, abilitySlot: preferred.slot };
  }

  if (preferredSlot) {
    const slot1 = abilities.find((a) => a.slot === 1);
    if (slot1) {
      return { abilityId: slot1.abilityId, abilitySlot: 1 };
    }
  }

  const pool = abilities;
  const index = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  const chosen = pool[Math.max(0, index)] ?? pool[0];
  if (!chosen) {
    return { abilityId: DEFAULT_ABILITY_ID, abilitySlot: 1 };
  }

  return { abilityId: chosen.abilityId, abilitySlot: chosen.slot };
};
