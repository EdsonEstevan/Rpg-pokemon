import type { BattlePokemon, BattleState, BattleVolatiles } from '../../types/battle';
import type { StatusName } from '../../types/pokemon';

const statusLabels: Record<StatusName, string> = {
  none: 'NONE',
  poison: 'PSN',
  burn: 'BRN',
  paralysis: 'PAR',
  sleep: 'SLP',
  freeze: 'FRZ',
};

export const getStatusLabel = (status: StatusName): string => statusLabels[status] ?? status;

const randomSleepTurns = (rng: () => number = Math.random): number => 1 + Math.floor(rng() * 3);

const abilityLabels: Record<string, string> = {
  immunity: 'Immunity',
  limber: 'Limber',
  insomnia: 'Insomnia',
  'vital-spirit': 'Vital Spirit',
  'water-veil': 'Water Veil',
  'magma-armor': 'Magma Armor',
};

const getAbilityLabel = (abilityId?: string | null): string => {
  if (!abilityId) return 'Ability';
  if (abilityLabels[abilityId]) return abilityLabels[abilityId];
  return abilityId
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

export type CanApplyStatusResult = {
  ok: boolean;
  reason?: 'type' | 'already' | 'ability';
  blockedByAbilityId?: string;
};

export const canApplyStatus = (target: BattlePokemon, status: StatusName): CanApplyStatusResult => {
  if (status === 'none') {
    return { ok: false, reason: 'already' };
  }

  if (target.status !== 'none') {
    return { ok: false, reason: 'already' };
  }

  if (status === 'poison' && (target.types.includes('poison') || target.types.includes('steel'))) {
    return { ok: false, reason: 'type' };
  }

  if (
    (status === 'poison' && target.abilityId === 'immunity') ||
    (status === 'paralysis' && target.abilityId === 'limber') ||
    (status === 'sleep' && (target.abilityId === 'insomnia' || target.abilityId === 'vital-spirit')) ||
    (status === 'burn' && target.abilityId === 'water-veil') ||
    (status === 'freeze' && target.abilityId === 'magma-armor')
  ) {
    return { ok: false, reason: 'ability', blockedByAbilityId: target.abilityId };
  }

  return { ok: true };
};

export const tryApplyStatus = (
  _attacker: BattlePokemon | null,
  target: BattlePokemon,
  newStatus: StatusName,
  chance = 1,
  _sourceLabel?: string,
  options?: { turns?: number; targetLabel?: string; rng?: () => number },
): {
  target: BattlePokemon;
  applied: boolean;
  blocked: boolean;
  reason?: CanApplyStatusResult['reason'];
  messages: string[];
} => {
  const rng = options?.rng ?? Math.random;
  const targetLabel = options?.targetLabel ?? target.speciesName;
  const messages: string[] = [];

  if (newStatus === 'none') {
    return { target, applied: false, blocked: false, messages };
  }

  if (chance < 1 && rng() >= chance) {
    messages.push(`${targetLabel} resistiu ao status.`);
    return { target, applied: false, blocked: false, messages };
  }

  const canResult = canApplyStatus(target, newStatus);
  if (!canResult.ok) {
    if (canResult.reason === 'already') {
      messages.push(`${targetLabel} já está afetado por status!`);
    } else if (canResult.reason === 'type') {
      if (newStatus === 'poison') {
        messages.push(`${targetLabel} não pode ser envenenado!`);
      } else if (newStatus === 'paralysis') {
        messages.push(`${targetLabel} não pode ser paralisado!`);
      } else {
        messages.push(`${targetLabel} não pode receber esse status!`);
      }
    } else if (canResult.reason === 'ability') {
      messages.push(`${targetLabel} ativou ${getAbilityLabel(canResult.blockedByAbilityId)}!`);
      messages.push('O status foi bloqueado!');
    }

    return {
      target,
      applied: false,
      blocked: canResult.reason === 'ability',
      reason: canResult.reason,
      messages,
    };
  }

  let statusTurns: number | undefined;
  if (newStatus === 'sleep') {
    statusTurns = options?.turns ?? randomSleepTurns(rng);
  }

  const appliedTarget: BattlePokemon = { ...target, status: newStatus, statusTurns };
  const appliedMessage: Record<StatusName, string> = {
    poison: `${targetLabel} foi envenenado!`,
    burn: `${targetLabel} foi queimado!`,
    paralysis: `${targetLabel} ficou paralisado!`,
    sleep: `${targetLabel} adormeceu!`,
    freeze: `${targetLabel} foi congelado!`,
    none: `${targetLabel} foi curado!`,
  };

  messages.push(appliedMessage[newStatus] ?? `${targetLabel} recebeu um status!`);

  return { target: appliedTarget, applied: true, blocked: false, messages };
};

export const canAct = (
  pokemon: BattlePokemon,
  rng: () => number = Math.random,
): { pokemon: BattlePokemon; canAct: boolean; messages: string[] } => {
  const messages: string[] = [];
  let next = pokemon;

  if (pokemon.status === 'paralysis') {
    if (rng() < 0.25) {
      messages.push(`${pokemon.speciesName} está paralisado! Não consegue se mover!`);
      return { pokemon, canAct: false, messages };
    }
    return { pokemon, canAct: true, messages };
  }

  if (pokemon.status === 'sleep') {
    const turns = pokemon.statusTurns ?? 1;
    if (turns <= 1) {
      next = { ...pokemon, status: 'none', statusTurns: undefined };
      messages.push(`${pokemon.speciesName} acordou!`);
      return { pokemon: next, canAct: true, messages };
    }
    next = { ...pokemon, statusTurns: turns - 1 };
    messages.push(`${pokemon.speciesName} está dormindo.`);
    return { pokemon: next, canAct: false, messages };
  }

  if (pokemon.status === 'freeze') {
    if (rng() < 0.1) {
      next = { ...pokemon, status: 'none', statusTurns: undefined };
      messages.push(`${pokemon.speciesName} descongelou!`);
      return { pokemon: next, canAct: true, messages };
    }
    messages.push(`${pokemon.speciesName} está congelado e não consegue agir!`);
    return { pokemon, canAct: false, messages };
  }

  return { pokemon, canAct: true, messages };
};

export const applyEndOfTurnStatus = (
  pokemon: BattlePokemon,
  label: string,
): { pokemon: BattlePokemon; messages: string[] } => {
  const messages: string[] = [];
  let next = pokemon;

  const applyTick = (msg: string) => {
    const loss = Math.max(1, Math.floor(pokemon.maxHp / 8));
    const newHp = Math.max(0, pokemon.currentHp - loss);
    next = { ...next, currentHp: newHp };
    messages.push(`${msg} (-${loss})`);
  };

  if (pokemon.status === 'poison') {
    applyTick(`${label} sofreu com o veneno!`);
  }

  if (pokemon.status === 'burn') {
    applyTick(`${label} sofreu com a queimadura!`);
  }

  return { pokemon: next, messages };
};

const applyLeechSeedTick = (
  target: BattlePokemon,
  seeder: BattlePokemon,
  seederSide: 'player' | 'enemy',
  targetSide: 'player' | 'enemy',
): { target: BattlePokemon; seeder: BattlePokemon; messages: string[] } => {
  if (target.currentHp <= 0) {
    return { target, seeder, messages: [] };
  }

  const messages: string[] = [];
  const loss = Math.max(1, Math.floor(target.maxHp / 8));
  const nextHp = Math.max(0, target.currentHp - loss);
  const drainedTarget: BattlePokemon = { ...target, currentHp: nextHp };
  const targetLabel = targetSide === 'player' ? `Seu ${target.speciesName}` : target.speciesName;
  messages.push(`O HP de ${targetLabel} é drenado por Leech Seed! (-${loss})`);

  let healedSeeder = seeder;
  const healAmount = Math.min(loss, Math.max(0, seeder.maxHp - seeder.currentHp));
  if (seeder.currentHp > 0 && healAmount > 0) {
    healedSeeder = { ...seeder, currentHp: seeder.currentHp + healAmount };
  }
  const seederLabel = seederSide === 'player' ? `Seu ${seeder.speciesName}` : seeder.speciesName;
  messages.push(`${seederLabel} recuperou ${healAmount} HP!`);

  return { target: drainedTarget, seeder: healedSeeder, messages };
};

const applyTrapTick = (
  pokemon: BattlePokemon,
  side: 'player' | 'enemy',
): { pokemon: BattlePokemon; messages: string[] } => {
  const trapped = pokemon.volatiles?.trapped;
  if (!trapped || pokemon.currentHp <= 0) {
    return { pokemon, messages: [] };
  }

  const messages: string[] = [];
  const loss = Math.max(1, Math.floor(pokemon.maxHp / 16));
  const nextHp = Math.max(0, pokemon.currentHp - loss);
  const label = side === 'player' ? `Seu ${pokemon.speciesName}` : pokemon.speciesName;
  messages.push(`${label} sofre com o ataque de aprisionamento! (-${loss})`);

  const turns = trapped.turns - 1;
  let nextVolatiles: BattleVolatiles = { ...pokemon.volatiles, trapped: { ...trapped, turns } };
  if (turns <= 0) {
    const rest: BattleVolatiles = { ...nextVolatiles };
    delete rest.trapped;
    nextVolatiles = rest;
    messages.push(`${label} se libertou!`);
  }

  return {
    pokemon: {
      ...pokemon,
      currentHp: nextHp,
      volatiles: nextVolatiles,
    },
    messages,
  };
};

export const applyEndOfTurnVolatiles = (
  battle: BattleState,
): { playerPokemon: BattlePokemon; enemyPokemon: BattlePokemon; messages: string[] } => {
  let playerPokemon = battle.player.pokemon;
  let enemyPokemon = battle.enemy.pokemon;
  const messages: string[] = [];

  if (playerPokemon.seededBy) {
    const seederSide = playerPokemon.seededBy;
    const seeder = seederSide === 'player' ? playerPokemon : enemyPokemon;
    const { target, seeder: updatedSeeder, messages: seedMessages } = applyLeechSeedTick(
      playerPokemon,
      seeder,
      seederSide,
      'player',
    );
    playerPokemon = target;
    if (seederSide === 'player') {
      playerPokemon = updatedSeeder;
    } else {
      enemyPokemon = updatedSeeder;
    }
    messages.push(...seedMessages);
  }

  if (enemyPokemon.seededBy) {
    const seederSide = enemyPokemon.seededBy;
    const seeder = seederSide === 'player' ? playerPokemon : enemyPokemon;
    const { target, seeder: updatedSeeder, messages: seedMessages } = applyLeechSeedTick(
      enemyPokemon,
      seeder,
      seederSide,
      'enemy',
    );
    enemyPokemon = target;
    if (seederSide === 'player') {
      playerPokemon = updatedSeeder;
    } else {
      enemyPokemon = updatedSeeder;
    }
    messages.push(...seedMessages);
  }

  const playerTrap = applyTrapTick(playerPokemon, 'player');
  playerPokemon = playerTrap.pokemon;
  messages.push(...playerTrap.messages);

  const enemyTrap = applyTrapTick(enemyPokemon, 'enemy');
  enemyPokemon = enemyTrap.pokemon;
  messages.push(...enemyTrap.messages);

  return { playerPokemon, enemyPokemon, messages };
};
