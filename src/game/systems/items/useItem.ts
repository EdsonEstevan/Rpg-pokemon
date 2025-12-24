import type { BattlePokemon } from '../../types/battle';
import type { ItemDef, ItemId } from '../../types/items';
import { fireRedItemsById } from '@/data/firered/items/items';
import { getSpecies } from '@/data/firered/dexDB';
import { computeCatchGen3 } from '../capture/catchGen3';
import { getBallBonus } from '../capture/ballBonus';

export interface HealResult {
  type: 'heal';
  item: ItemDef;
  amount: number;
  applied: boolean;
}

export interface CaptureResult {
  type: 'capture';
  item: ItemDef;
  chance: number;
  success: boolean;
  shakes: number;
  X?: number;
  Y?: number;
}

export interface NoEffectResult {
  type: 'none';
  reason: 'invalid' | 'no-effect';
  item?: ItemDef;
}

export type ItemUseResult = HealResult | CaptureResult | NoEffectResult;

export const getItemDefinition = (itemId: ItemId): ItemDef | null => {
  return fireRedItemsById[itemId] ?? null;
};

export const applyHealingItem = (pokemon: BattlePokemon, item: ItemDef): HealResult => {
  const healAmount = item.healAmount ?? 0;
  if (healAmount <= 0) {
    return {
      type: 'heal',
      item,
      amount: 0,
      applied: false,
    };
  }

  if (pokemon.currentHp <= 0) {
    return {
      type: 'heal',
      item,
      amount: 0,
      applied: false,
    };
  }

  const missingHp = Math.max(pokemon.maxHp - pokemon.currentHp, 0);
  if (missingHp <= 0) {
    return {
      type: 'heal',
      item,
      amount: 0,
      applied: false,
    };
  }

  const actualHeal = Math.min(healAmount, missingHp);
  return {
    type: 'heal',
    item,
    amount: actualHeal,
    applied: actualHeal > 0,
  };
};

const statusBonus = (status: BattlePokemon['status']): number => {
  if (status === 'sleep' || status === 'freeze') return 2;
  if (status === 'paralysis' || status === 'poison' || status === 'burn') return 1.5;
  return 1;
};

export const attemptCapture = (
  pokemon: BattlePokemon,
  item: ItemDef,
  ctx: { turnsPassed: number; dexOwned: boolean; rng?: () => number },
): CaptureResult => {
  if (item.id === 'master-ball') {
    return { type: 'capture', item, chance: 1, success: true, shakes: 3, X: 255 };
  }

  const species = getSpecies(pokemon.speciesId);
  const catchRate = species?.catchRate ?? 255;

  const ballBonus = getBallBonus(item.id, {
    targetTypes: pokemon.types,
    targetLevel: pokemon.level,
    turnsPassed: ctx.turnsPassed,
    dexOwned: ctx.dexOwned,
  });

  const result = computeCatchGen3({
    maxHp: pokemon.maxHp,
    currentHp: pokemon.currentHp,
    catchRate,
    ballBonus,
    statusBonus: statusBonus(pokemon.status),
    rng: ctx.rng,
  });

  const chance = result.Y ? Math.pow(Math.min(result.Y, 65535) / 65535, 4) : 1;

  return {
    type: 'capture',
    item,
    chance,
    success: result.caught,
    shakes: result.shakes,
    X: result.X,
    Y: result.Y,
  };
};
