import type { BattlePokemon } from '../../types/battle';
import { getStageMultiplier } from './stages';

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

export const calculateHitChance = (
  baseAccuracy: number,
  attacker: BattlePokemon,
  defender: BattlePokemon,
): number => {
  const accMultiplier = getStageMultiplier('accuracy', attacker.stages.accuracy);
  const evaMultiplier = getStageMultiplier('evasion', defender.stages.evasion);
  const adjusted = baseAccuracy * (accMultiplier / evaMultiplier);
  return clamp(Math.round(adjusted), 1, 100);
};

export const rollForHit = (
  baseAccuracy: number,
  attacker: BattlePokemon,
  defender: BattlePokemon,
): { hits: boolean; chance: number } => {
  const chance = calculateHitChance(baseAccuracy, attacker, defender);
  const roll = Math.random() * 100;
  return { hits: roll < chance, chance };
};
