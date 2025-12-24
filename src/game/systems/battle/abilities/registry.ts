import type { BattlePokemon, BattleState } from '../../../types/battle';
import type { MoveData } from '../../../types/pokemon';
import { applyStageChange } from '../stages';
import { tryApplyStatus } from '../status';

export type AbilityCtx = {
  battleState: BattleState | null;
  attacker: BattlePokemon;
  defender: BattlePokemon;
  move: MoveData | null;
  side: 'player' | 'enemy';
  log: (message: string) => void;
  rng: () => number;
  baseEffectiveness?: number;
  finalEffectiveness?: number;
};

export type AbilityEndTurnCtx = {
  battleState: BattleState | null;
  pokemon: BattlePokemon;
  side: 'player' | 'enemy';
  log: (message: string) => void;
  rng: () => number;
};

type AbilityAfterDamageResult = { attacker?: BattlePokemon; defender?: BattlePokemon };

export type AbilityHandlers = {
  onSwitchIn?: (ctx: AbilityCtx) => BattleState | void;
  modifyMovePower?: (ctx: AbilityCtx) => number | null | undefined;
  modifyTypeEffectiveness?: (ctx: AbilityCtx) => number | null | undefined;
  onAfterDamaged?: (ctx: AbilityCtx) => AbilityAfterDamageResult | void;
  onImmuneHit?: (ctx: AbilityCtx) => AbilityAfterDamageResult | void;
  onEndTurn?: (ctx: AbilityEndTurnCtx) => BattlePokemon | void;
};

const powAbility = (type: string, abilityName: string, ctx: AbilityCtx): number | undefined => {
  const hpRatio = ctx.attacker.currentHp / Math.max(1, ctx.attacker.maxHp);
  if (!ctx.move || ctx.move.type !== type || hpRatio > 1 / 3) {
    return undefined;
  }
  ctx.log?.(`${ctx.attacker.speciesName} ativou ${abilityName}!`);
  return 1.5;
};

const isPoisonImmune = (pokemon: BattlePokemon) => pokemon.types.includes('poison') || pokemon.types.includes('steel');
const isParalysisImmune = (_pokemon: BattlePokemon) => {
  void _pokemon;
  return false;
};

const applyContactStatus = (
  ctx: AbilityCtx,
  status: 'poison' | 'paralysis' | 'sleep',
  abilityName: string,
): AbilityAfterDamageResult | undefined => {
  if (!ctx.move?.makesContact) {
    return undefined;
  }
  const target = ctx.attacker;
  const result = tryApplyStatus(ctx.defender, target, status, 1, abilityName, {
    targetLabel: target.speciesName,
    rng: ctx.rng,
  });

  if (!result.applied && !result.blocked) {
    return undefined;
  }

  ctx.log(`${ctx.defender.speciesName} ativou ${abilityName}!`);
  result.messages.forEach((msg) => ctx.log(msg));

  return { attacker: result.target };
};

const healFraction = (pokemon: BattlePokemon, fraction: number): { pokemon: BattlePokemon; healed: number } => {
  const healAmount = Math.max(1, Math.floor(pokemon.maxHp * fraction));
  const nextHp = Math.min(pokemon.maxHp, pokemon.currentHp + healAmount);
  return { pokemon: { ...pokemon, currentHp: nextHp }, healed: nextHp - pokemon.currentHp };
};

export const Abilities: Record<string, AbilityHandlers> = {
  overgrow: {
    modifyMovePower: (ctx) => powAbility('grass', 'Overgrow', ctx),
  },
  blaze: {
    modifyMovePower: (ctx) => powAbility('fire', 'Blaze', ctx),
  },
  torrent: {
    modifyMovePower: (ctx) => powAbility('water', 'Torrent', ctx),
  },
  intimidate: {
    onSwitchIn: (ctx) => {
      if (!ctx.battleState) {
        return;
      }
      const result = applyStageChange(ctx.defender, 'atk', -1);
      ctx.log(`${ctx.attacker.speciesName} ativou Intimidate!`);
      ctx.log(`O Atk de ${ctx.defender.speciesName} caiu!`);

      const nextBattle: BattleState =
        ctx.side === 'player'
          ? { ...ctx.battleState, enemy: { ...ctx.battleState.enemy, pokemon: result.pokemon } }
          : { ...ctx.battleState, player: { ...ctx.battleState.player, pokemon: result.pokemon } };

      return nextBattle;
    },
  },
  levitate: {
    modifyTypeEffectiveness: (ctx) => {
      if (!ctx.move || ctx.move.type !== 'ground') {
        return undefined;
      }
      ctx.log(`${ctx.defender.speciesName} ativou Levitate!`);
      return 0;
    },
  },
  static: {
    onAfterDamaged: (ctx) => {
      if (!ctx.move?.makesContact) {
        return;
      }
      if (ctx.attacker.status !== 'none') {
        return;
      }
      if (ctx.rng() >= 0.3) {
        return;
      }
      return applyContactStatus(ctx, 'paralysis', 'Static');
    },
  },
  'poison-point': {
    onAfterDamaged: (ctx) => {
      if (!ctx.move?.makesContact) {
        return;
      }
      if (ctx.attacker.status !== 'none') {
        return;
      }
      if (ctx.rng() >= 0.3) {
        return;
      }
      return applyContactStatus(ctx, 'poison', 'Poison Point');
    },
  },
  'effect-spore': {
    onAfterDamaged: (ctx) => {
      if (!ctx.move?.makesContact) {
        return;
      }
      if (ctx.attacker.status !== 'none') {
        return;
      }
      if (ctx.rng() >= 0.3) {
        return;
      }

      const options = (['sleep', 'poison', 'paralysis'] as const).filter((status): status is 'sleep' | 'poison' | 'paralysis' => {
        if (status === 'poison') return !isPoisonImmune(ctx.attacker);
        if (status === 'paralysis') return !isParalysisImmune(ctx.attacker);
        return true;
      });

      if (!options.length) {
        return;
      }

      const choiceIndex = Math.floor(ctx.rng() * options.length);
      const chosen = options[Math.max(0, Math.min(options.length - 1, choiceIndex))];
      if (!chosen) {
        return;
      }

      return applyContactStatus(ctx, chosen, 'Effect Spore');
    },
  },
  'shed-skin': {
    onEndTurn: (ctx) => {
      const pokemon = ctx.pokemon;
      if (pokemon.currentHp <= 0) {
        return;
      }
      if (pokemon.status === 'none') {
        return;
      }
      if (ctx.rng() >= 1 / 3) {
        return;
      }

      ctx.log(`${pokemon.speciesName} ativou Shed Skin!`);
      ctx.log(`${pokemon.speciesName} se curou do status!`);
      return { ...pokemon, status: 'none', statusTurns: undefined };
    },
  },
  'speed-boost': {
    onEndTurn: (ctx) => {
      const pokemon = ctx.pokemon;
      if (pokemon.currentHp <= 0) {
        return;
      }

      const currentStage = pokemon.stages.speed ?? 0;
      if (currentStage >= 6) {
        return;
      }

      const result = applyStageChange(pokemon, 'speed', 1);
      ctx.log(`${pokemon.speciesName} ativou Speed Boost!`);
      ctx.log(`Speed de ${pokemon.speciesName} aumentou!`);
      return result.pokemon;
    },
  },
  'water-absorb': {
    modifyTypeEffectiveness: (ctx) => {
      if (!ctx.move || ctx.move.power === undefined || ctx.move.power <= 0) {
        return undefined;
      }
      return ctx.move.type === 'water' ? 0 : undefined;
    },
    onImmuneHit: (ctx) => {
      const { pokemon, healed } = healFraction(ctx.defender, 0.25);
      ctx.log(`${ctx.defender.speciesName} ativou Water Absorb!`);
      if (healed > 0) {
        ctx.log(`${ctx.defender.speciesName} recuperou ${healed} HP!`);
      }
      return { defender: pokemon };
    },
  },
  'volt-absorb': {
    modifyTypeEffectiveness: (ctx) => {
      if (!ctx.move || ctx.move.power === undefined || ctx.move.power <= 0) {
        return undefined;
      }
      return ctx.move.type === 'electric' ? 0 : undefined;
    },
    onImmuneHit: (ctx) => {
      const { pokemon, healed } = healFraction(ctx.defender, 0.25);
      ctx.log(`${ctx.defender.speciesName} ativou Volt Absorb!`);
      if (healed > 0) {
        ctx.log(`${ctx.defender.speciesName} recuperou ${healed} HP!`);
      }
      return { defender: pokemon };
    },
  },
  'flash-fire': {
    modifyTypeEffectiveness: (ctx) => {
      if (!ctx.move || ctx.move.power === undefined || ctx.move.power <= 0) {
        return undefined;
      }
      return ctx.move.type === 'fire' ? 0 : undefined;
    },
    onImmuneHit: (ctx) => {
      ctx.log(`${ctx.defender.speciesName} ativou Flash Fire!`);
      ctx.log(`O poder dos golpes de fogo de ${ctx.defender.speciesName} aumentou!`);
      return { defender: { ...ctx.defender, flashFireActive: true } };
    },
    modifyMovePower: (ctx) => {
      if (ctx.attacker.abilityId !== 'flash-fire') {
        return undefined;
      }
      if (!ctx.attacker.flashFireActive) {
        return undefined;
      }
      if (!ctx.move || ctx.move.type !== 'fire') {
        return undefined;
      }
      ctx.log(`${ctx.attacker.speciesName} está com Flash Fire!`);
      return 1.5;
    },
  },
};

export const getAbilityHandlers = (abilityId: string | null | undefined): AbilityHandlers => {
  return abilityId && Abilities[abilityId] ? Abilities[abilityId] : {};
};
