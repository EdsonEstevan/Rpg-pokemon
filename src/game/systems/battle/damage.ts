import type { BattlePokemon, BattleState } from '../../types/battle';
import type { MoveData, StatSpread, Stats, NatureId } from '../../types/pokemon';
import { calcStatsGen3, normalizeNatureId, normalizeStatSpread } from '../../core/statsGen3';
import { getTypeEffectiveness } from './typeChart';
import { getStageMultiplier } from './stages';
import { getAbilityHandlers } from './abilities/registry';

const randInt = (min: number, max: number, rng: () => number = Math.random): number => {
  return Math.floor(rng() * (max - min + 1)) + min;
};

export const calculateHpStat = (baseHp: number, level: number, iv = 0, ev = 0): number => {
  return Math.floor(((2 * baseHp + iv + Math.floor(ev / 4)) * level) / 100 + level + 10);
};

export const calculateOtherStat = (baseStat: number, level: number, iv = 0, ev = 0, natureMod = 1): number => {
  const baseValue = Math.floor(((2 * baseStat + iv + Math.floor(ev / 4)) * level) / 100 + 5);
  return Math.floor(baseValue * natureMod);
};

export const buildBattleStats = (
  baseStats: Stats,
  level: number,
  ivs: StatSpread,
  evs: StatSpread,
  natureId: NatureId,
): Stats => {
  return calcStatsGen3(baseStats, level, normalizeStatSpread(ivs, 0), normalizeStatSpread(evs, 0), normalizeNatureId(natureId));
};

export const computeDamage = (
  attacker: BattlePokemon,
  defender: BattlePokemon,
  move: MoveData,
  options?: { battleState?: BattleState; side: 'player' | 'enemy'; log?: (message: string) => void; rng?: () => number },
): {
  damage: number;
  typeEffectiveness: number;
  baseEffectiveness: number;
  effOverride?: number | null;
  overrideApplied: boolean;
  isCrit: boolean;
  roll: number;
} => {
  const power = move.power ?? 0;
  if (power <= 0) {
    return {
      damage: 0,
      typeEffectiveness: 1,
      baseEffectiveness: 1,
      effOverride: undefined,
      overrideApplied: false,
      isCrit: false,
      roll: 1,
    };
  }

  const isSpecial = move.category === 'special';
  const attackStat = isSpecial ? attacker.stats.specialAttack : attacker.stats.attack;
  const defenseStat = isSpecial ? defender.stats.specialDefense : defender.stats.defense;

  const attackStage = isSpecial ? attacker.stages.spAtk : attacker.stages.atk;
  const defenseStage = isSpecial ? defender.stages.spDef : defender.stages.def;

  const critStage = Math.max(0, move.critStageBonus ?? 0);
  const critProbTable: number[] = [1 / 16, 1 / 8, 1 / 4, 1 / 3];
  const stageIndex = Math.min(critStage, critProbTable.length - 1);
  const critChance = (critProbTable[stageIndex] !== undefined ? critProbTable[stageIndex] : critProbTable[0]) as number;
  const rng = options?.rng ?? Math.random;
  const isCrit = rng() < critChance;

  const attackStageForCalc = isCrit ? Math.max(0, attackStage) : attackStage;
  const defenseStageForCalc = isCrit && defenseStage > 0 ? 0 : defenseStage;

  let effectiveAttack = Math.floor(attackStat * getStageMultiplier(isSpecial ? 'spAtk' : 'atk', attackStageForCalc));
  const effectiveDefense = Math.max(
    1,
    Math.floor(defenseStat * getStageMultiplier(isSpecial ? 'spDef' : 'def', defenseStageForCalc)),
  );

  if (!isSpecial && attacker.status === 'burn') {
    effectiveAttack = Math.floor(effectiveAttack * 0.5);
  }

  const attackerAbility = getAbilityHandlers(attacker.abilityId);
  const defenderAbility = getAbilityHandlers(defender.abilityId);

  const log = options?.log;
  const ctxBase = {
    battleState: options?.battleState ?? null,
    attacker,
    defender,
    move,
    side: options?.side ?? 'player',
    log: log ?? (() => {}),
    rng,
  };

  const abilityMultiplier = attackerAbility.modifyMovePower?.(ctxBase) ?? 1;

  let damage = Math.floor(
    (((2 * attacker.level) / 5 + 2) * power * (effectiveAttack / Math.max(effectiveDefense, 1))) / 50 + 2,
  );

  const baseEffectiveness = move.ignoreTypeChart ? 1 : getTypeEffectiveness(move.type, defender.types);
  const effOverride = move.ignoreTypeChart ? undefined : defenderAbility.modifyTypeEffectiveness?.(ctxBase);
  const typeEffectiveness =
    move.ignoreTypeChart || effOverride === null || effOverride === undefined
      ? baseEffectiveness
      : baseEffectiveness * effOverride;
  const overrideApplied = !move.ignoreTypeChart && effOverride !== null && effOverride !== undefined;
  if (typeEffectiveness === 0) {
    return { damage: 0, typeEffectiveness, baseEffectiveness, effOverride, overrideApplied, isCrit, roll: 1 };
  }

  if (isCrit) {
    damage = Math.floor(damage * 2);
  }

  if (attacker.types.includes(move.type)) {
    damage = Math.floor(damage * 1.5);
  }

  damage = Math.floor(damage * abilityMultiplier);
  damage = Math.floor(damage * typeEffectiveness);

  const rollInt = randInt(85, 100, rng);
  const roll = rollInt / 100;
  damage = Math.max(1, Math.floor(damage * roll));

  return { damage, typeEffectiveness, baseEffectiveness, effOverride, overrideApplied, isCrit, roll };
};
