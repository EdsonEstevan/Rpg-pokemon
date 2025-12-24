import type { GameState } from '../../engine/gameState';
import type { BattleMoveOption, BattlePokemon, BattleState } from '../../types/battle';
import type {
  AbilitySlot,
  MoveData,
  MoveId,
  MoveSlot,
  PartyPokemon,
  PokemonGender,
  SpeciesId,
  StatusName,
} from '../../types/pokemon';
import type { ItemId, Inventory } from '../../types/items';
import { fireRedTrainersById } from '../../../data/firered/trainers/trainers';
import { buildBattleStats, computeDamage } from './damage';
import { applyEndOfTurnStatus, applyEndOfTurnVolatiles, canAct, tryApplyStatus } from './status';
import { grantXp } from '../progression/xp';
import { enqueueLevelUpMoves, processMoveLearnQueue } from '../progression/moveLearnQueue';
import { attemptCapture, applyHealingItem, getItemDefinition } from '../items/useItem';
import { chooseEnemyMove } from './ai';
import { applyStageChange, getStageMultiplier } from './stages';
import { rollForHit } from './hitChance';
import { getLevelEvolution } from '../progression/evolution';
import { getSpecies, getMove, getMovesUpToLevel, getLevelUpMoves, allMoves } from '@/data/firered/dexDB';
import { rollIvs, rollNatureId, zeroEvs, resolveGenetics } from '../../core/statsGen3';
import { pickAbilityForSpecies } from '../../core/abilities';
import { getAbilityHandlers } from './abilities/registry';
import { ensureMoveSlots, normalizeMoveSlots } from '../../core/moveSlots';

const MIN_DAMAGE = 1;
const movesDb = new Map(allMoves.map((m) => [m.id, m]));
const MAX_PARTY_SIZE = 6;

const randomGender = (rng: () => number = Math.random): PokemonGender => (rng() < 0.5 ? 'm' : 'f');

const STRUGGLE_MOVE: MoveData = {
  id: 'struggle',
  name: 'Struggle',
  type: 'typeless',
  category: 'physical',
  power: 50,
  alwaysHits: true,
  ignoreTypeChart: true,
  recoilFraction: 0.25,
};

const baseStages = () => ({
  atk: 0,
  def: 0,
  spAtk: 0,
  spDef: 0,
  speed: 0,
  accuracy: 0,
  evasion: 0,
});

const markPokedexSeen = (state: GameState, speciesId: SpeciesId): GameState => {
  return {
    ...state,
    pokedex: {
      ...state.pokedex,
      seen: {
        ...state.pokedex.seen,
        [speciesId]: true,
      },
      caught: { ...state.pokedex.caught },
    },
  };
};

const markPokedexCaught = (state: GameState, speciesId: SpeciesId): GameState => {
  return {
    ...state,
    pokedex: {
      seen: {
        ...state.pokedex.seen,
        [speciesId]: true,
      },
      caught: {
        ...state.pokedex.caught,
        [speciesId]: true,
      },
    },
  };
};

const createBattlePokemonFromSpecies = (speciesId: SpeciesId, level: number): BattlePokemon | null => {
  const species = getSpecies(speciesId);
  if (!species) {
    return null;
  }

  const genetics = { ivs: rollIvs(), evs: zeroEvs, natureId: rollNatureId() };
  const ability = pickAbilityForSpecies(speciesId);
  const stats = buildBattleStats(species.baseStats, level, genetics.ivs, genetics.evs, genetics.natureId);
  const knownMoves = getMovesUpToLevel(speciesId, level).map((entry) => entry.moveId).filter((id) => Boolean(getMove(id)));
  const moveSlots = toMoveSlots(knownMoves.length ? knownMoves : ['tackle']);

  return {
    speciesId,
    speciesName: species.name,
    level,
    currentHp: stats.hp,
    maxHp: stats.hp,
    moves: moveSlots,
    stats,
    abilityId: ability.abilityId,
    abilitySlot: ability.abilitySlot,
    flashFireActive: false,
    ivs: genetics.ivs,
    evs: genetics.evs,
    natureId: genetics.natureId,
    types: species.types,
    status: 'none',
    statusTurns: 0,
    volatiles: {},
    gender: species.gender ?? randomGender(),
    stages: baseStages(),
  };
};

const createBattlePokemonFromTrainerMon = (speciesId: SpeciesId, level: number, moveIds?: MoveId[]): BattlePokemon | null => {
  const species = getSpecies(speciesId);
  if (!species) {
    return null;
  }

  const genetics = { ivs: rollIvs(), evs: zeroEvs, natureId: rollNatureId() };
  const ability = pickAbilityForSpecies(speciesId);
  const stats = buildBattleStats(species.baseStats, level, genetics.ivs, genetics.evs, genetics.natureId);
  const knownMoves = moveIds && moveIds.length
    ? moveIds
    : getMovesUpToLevel(speciesId, level).map((entry) => entry.moveId).filter((id) => Boolean(getMove(id)));
  const moveSlots = toMoveSlots(knownMoves);

  return {
    speciesId,
    speciesName: species.name,
    level,
    currentHp: stats.hp,
    maxHp: stats.hp,
    moves: moveSlots,
    stats,
    abilityId: ability.abilityId,
    abilitySlot: ability.abilitySlot,
    flashFireActive: false,
    ivs: genetics.ivs,
    evs: genetics.evs,
    natureId: genetics.natureId,
    types: species.types,
    status: 'none',
    statusTurns: 0,
    volatiles: {},
    gender: species.gender ?? randomGender(),
    stages: baseStages(),
  };
};

const createBattlePokemonFromParty = (pokemon: PartyPokemon): BattlePokemon | null => {
  const species = getSpecies(pokemon.speciesId);
  if (!species) {
    return null;
  }

  const genetics = resolveGenetics(pokemon);
  const preferredSlot: AbilitySlot | undefined = (pokemon.abilitySlot as AbilitySlot | undefined) ?? 1;
  const ability = pickAbilityForSpecies(pokemon.speciesId, Math.random, preferredSlot);
  const stats = buildBattleStats(species.baseStats, pokemon.level, genetics.ivs, genetics.evs, genetics.natureId);

  const moves = normalizeMoveSlots(pokemon.moves).slice(-4);

  return {
    speciesId: pokemon.speciesId,
    speciesName: pokemon.speciesName,
    level: pokemon.level,
    currentHp: pokemon.currentHp,
    maxHp: pokemon.maxHp,
    moves,
    stats,
    abilityId: pokemon.abilityId ?? ability.abilityId,
    abilitySlot: (pokemon.abilitySlot as AbilitySlot | undefined) ?? ability.abilitySlot,
    flashFireActive: false,
    ivs: genetics.ivs,
    evs: genetics.evs,
    natureId: genetics.natureId,
    types: species.types,
    status: pokemon.status ?? 'none',
    statusTurns: pokemon.statusTurns,
    volatiles: {},
    gender: pokemon.gender ?? species.gender ?? randomGender(),
    stages: baseStages(),
  };
};

const buildMoveOptions = (moves: MoveSlot[]): BattleMoveOption[] => {
  return moves
    .map((slot, index) => ({ slot, data: getMove(slot.id), index }))
    .filter((entry): entry is { slot: MoveSlot; data: MoveData; index: number } => Boolean(entry.data))
    .map(({ slot, data, index }) => ({
      slotIndex: index,
      id: data.id,
      name: data.name,
      type: data.type,
      category: data.category,
      power: data.power ?? MIN_DAMAGE,
      accuracy: data.accuracy ?? 100,
      currentPp: slot.currentPp,
      maxPp: slot.maxPp,
    }));
};

const cloneBattlePokemon = (pokemon: BattlePokemon): BattlePokemon => ({
  ...pokemon,
  stats: { ...pokemon.stats },
  moves: pokemon.moves.map((slot) => ({ ...slot })),
  abilityId: pokemon.abilityId,
  abilitySlot: pokemon.abilitySlot,
  flashFireActive: pokemon.flashFireActive ?? false,
  ivs: { ...pokemon.ivs },
  evs: { ...pokemon.evs },
  types: [...pokemon.types],
  volatiles: pokemon.volatiles ? { ...pokemon.volatiles } : {},
  stages: { ...pokemon.stages },
});

const updateEnemyTeamMember = (team: BattlePokemon[], index: number, pokemon: BattlePokemon): BattlePokemon[] => {
  if (index < 0 || index >= team.length) {
    return team;
  }

  const updated = [...team];
  updated[index] = pokemon;
  return updated;
};

const findNextAliveEnemyIndex = (team: BattlePokemon[]): number => team.findIndex((mon) => mon.currentHp > 0);

const sendTrainerPokemon = (battle: BattleState, nextIndex: number, log: string[]): { battle: BattleState; log: string[] } => {
  const nextMon = battle.enemyTeam[nextIndex];
  if (!nextMon) {
    return { battle, log };
  }

  const switched = cloneBattlePokemon(nextMon);
  const nextLog = appendLog(log, `O treinador enviou ${switched.speciesName}!`);
  const updatedBattle: BattleState = {
    ...battle,
    enemy: { ...battle.enemy, pokemon: switched },
    enemyActiveIndex: nextIndex,
    pendingEnemySendIndex: undefined,
    freeSwitchBeforeEnemySend: false,
    phase: 'CHOOSING_ACTION',
    log: nextLog,
    turnFlags: { playerActed: false, enemyActed: false },
  };
  const withAbility = applySwitchInAbility(updatedBattle, 'enemy');
  return { battle: withAbility, log: withAbility.log };
};

const appendLog = (log: string[], message: string): string[] => [...log, message];
const appendLogs = (log: string[], messages: string[]): string[] => messages.reduce((acc, msg) => (msg ? appendLog(acc, msg) : acc), log);

const toMoveSlots = (moves: Array<MoveId | MoveSlot>): MoveSlot[] => ensureMoveSlots(moves).slice(-4);

const hasUsableMoves = (moves: MoveSlot[]): boolean => moves.some((slot) => slot.currentPp > 0);

const enemyLabel = (battle: BattleState, enemyPokemon: BattlePokemon): string =>
  battle.kind === 'wild' ? `${enemyPokemon.speciesName} selvagem` : enemyPokemon.speciesName;

const applySwitchInAbility = (battle: BattleState, side: 'player' | 'enemy'): BattleState => {
  const self = side === 'player' ? battle.player.pokemon : battle.enemy.pokemon;
  const opponent = side === 'player' ? battle.enemy.pokemon : battle.player.pokemon;
  if (!self || !opponent) {
    return battle;
  }

  const handlers = getAbilityHandlers(self.abilityId);
  if (!handlers.onSwitchIn) {
    return battle;
  }
  let nextLog = battle.log;
  const log = (message: string) => {
    if (message) {
      nextLog = appendLog(nextLog, message);
    }
  };

  const nextBattle =
    handlers.onSwitchIn({
      battleState: battle,
      attacker: self,
      defender: opponent,
      move: null,
      side,
      log,
      rng: Math.random,
    }) ?? battle;

  return { ...nextBattle, log: nextLog, turnFlags: nextBattle.turnFlags ?? battle.turnFlags };
};

const tryApplyLeechSeed = (
  target: BattlePokemon,
  seederSide: 'player' | 'enemy',
  battleKind: BattleState['kind'],
): { target: BattlePokemon; messages: string[] } => {
  if (target.currentHp <= 0) {
    return { target, messages: [] };
  }

  const targetLabel =
    seederSide === 'player' && battleKind === 'wild' ? `${target.speciesName} selvagem` : target.speciesName;

  if (target.types.includes('grass')) {
    return { target, messages: [`${targetLabel} não foi afetado (tipo Grass).`] };
  }

  if (target.seededBy) {
    return { target, messages: [`${targetLabel} já está semeado.`] };
  }

  return {
    target: { ...target, seededBy: seederSide },
    messages: [`${targetLabel} foi semeado!`],
  };
};

const randInt = (min: number, max: number, rng: () => number = Math.random): number =>
  Math.floor(rng() * (max - min + 1)) + min;

const ensureVolatiles = (pokemon: BattlePokemon): BattlePokemon => ({
  ...pokemon,
  volatiles: pokemon.volatiles ? { ...pokemon.volatiles } : {},
});

const getEffectiveSpeed = (pokemon: BattlePokemon): number => {
  const stage = pokemon.stages?.speed ?? 0;
  const multiplier = getStageMultiplier('speed', stage);
  return Math.max(1, Math.floor(pokemon.stats.speed * multiplier));
};

const canAttemptEscape = (
  battle: BattleState,
  playerPokemon: BattlePokemon,
  enemyPokemon: BattlePokemon,
): { allowed: boolean; autoSuccess: boolean; message?: string } => {
  if (battle.kind !== 'wild') {
    return { allowed: false, autoSuccess: false, message: 'Não é possível fugir de batalhas contra treinador!' };
  }

  if (playerPokemon.abilityId === 'run-away') {
    return { allowed: true, autoSuccess: true, message: 'Run Away garante a fuga!' };
  }

  if (playerPokemon.volatiles?.trapped) {
    return { allowed: false, autoSuccess: false, message: 'Não pode fugir enquanto estiver preso!' };
  }

  const enemyAbility = enemyPokemon.abilityId;
  const enemyName = enemyLabel(battle, enemyPokemon);

  if (enemyAbility === 'shadow-tag' && !playerPokemon.types.includes('ghost')) {
    return { allowed: false, autoSuccess: false, message: `${enemyName} impede a fuga com Shadow Tag!` };
  }

  const isGrounded = !playerPokemon.types.includes('flying') && playerPokemon.abilityId !== 'levitate';
  if (enemyAbility === 'arena-trap' && isGrounded) {
    return { allowed: false, autoSuccess: false, message: `${enemyName} impede a fuga com Arena Trap!` };
  }

  if (enemyAbility === 'magnet-pull' && playerPokemon.types.includes('steel')) {
    return { allowed: false, autoSuccess: false, message: `${enemyName} atrai Pokémon de aço com Magnet Pull!` };
  }

  return { allowed: true, autoSuccess: false };
};

const CONFUSION_SELF_HIT: MoveData = {
  id: 'confusion-self-hit',
  name: 'Confusion Hit',
  type: 'typeless',
  category: 'physical',
  power: 40,
  accuracy: 100,
  alwaysHits: true,
  ignoreTypeChart: true,
};

const canActVolatiles = (
  battle: BattleState,
  pokemon: BattlePokemon,
  opponent: BattlePokemon,
  side: 'player' | 'enemy',
  rng: () => number = Math.random,
): { pokemon: BattlePokemon; opponent: BattlePokemon; canAct: boolean; acted: boolean; messages: string[] } => {
  let next = ensureVolatiles(pokemon);
  let nextOpponent = opponent;
  const messages: string[] = [];
  const label = side === 'player' ? `Seu ${pokemon.speciesName}` : enemyLabel(battle, pokemon);

  const infatuationSource = next.volatiles?.infatuatedBy;
  if (infatuationSource) {
    const validInfatuation =
      (next.gender === 'm' && opponent.gender === 'f') || (next.gender === 'f' && opponent.gender === 'm');
    if (!validInfatuation) {
      const { infatuatedBy: _removed, ...rest } = next.volatiles ?? {};
      next = { ...next, volatiles: rest };
      messages.push(`${label} não está mais apaixonado!`);
    }
  }

  if (next.volatiles?.flinched) {
    messages.push(`${label} recuou e não conseguiu se mover!`);
    next = { ...next, volatiles: { ...next.volatiles, flinched: false } };
    return { pokemon: next, opponent: nextOpponent, canAct: false, acted: true, messages };
  }

  if (next.volatiles?.infatuatedBy) {
    messages.push(`${label} está apaixonado!`);
    if (rng() < 0.5) {
      messages.push(`${label} não consegue atacar!`);
      return { pokemon: next, opponent: nextOpponent, canAct: false, acted: true, messages };
    }
  }

  const confusedTurns = next.volatiles?.confusedTurns ?? 0;
  if (confusedTurns > 0) {
    messages.push(`${label} está confuso!`);
    const willSelfHit = rng() < 0.5;
    const remaining = confusedTurns - 1;

    if (willSelfHit) {
      messages.push(`${label} se feriu na confusão!`);
      const damageResult = computeDamage(next, next, CONFUSION_SELF_HIT, {
        battleState: battle,
        side,
        rng,
      });
      const appliedDamage = Math.min(damageResult.damage, next.currentHp);
      next = {
        ...next,
        currentHp: Math.max(0, next.currentHp - appliedDamage),
        volatiles: { ...next.volatiles, confusedTurns: remaining > 0 ? remaining : undefined },
      };
      messages.push(`Recebeu ${appliedDamage} de dano.`);
      if (remaining <= 0) {
        messages.push(`${label} voltou ao normal!`);
      }
      return { pokemon: next, opponent: nextOpponent, canAct: false, acted: true, messages };
    }

    next = {
      ...next,
      volatiles: { ...next.volatiles, confusedTurns: remaining > 0 ? remaining : undefined },
    };
    if (remaining <= 0) {
      messages.push(`${label} voltou ao normal!`);
    }
  }

  return { pokemon: next, opponent: nextOpponent, canAct: true, acted: false, messages };
};

const applyOnHitVolatiles = (
  battle: BattleState,
  attacker: BattlePokemon,
  defender: BattlePokemon,
  move: MoveData,
  attackerSide: 'player' | 'enemy',
  turnFlags: BattleState['turnFlags'],
  finalEffectiveness: number,
  rng: () => number = Math.random,
): { attacker: BattlePokemon; defender: BattlePokemon; messages: string[] } => {
  const vol = (move.volatiles ?? {}) as {
    kind?: 'confuse' | 'flinch' | 'attract' | 'trap';
    chance?: number;
    minTurns?: number;
    maxTurns?: number;
  };

  if (!vol.kind || finalEffectiveness === 0) {
    return { attacker, defender, messages: [] };
  }

  const messages: string[] = [];
  const defenderSide = attackerSide === 'player' ? 'enemy' : 'player';
  const chance = typeof vol.chance === 'number' ? vol.chance : 100;
  if (rng() * 100 >= chance) {
    return { attacker, defender, messages };
  }

  let nextDefender = ensureVolatiles(defender);
  let nextAttacker = attacker;
  const defenderLabel = defenderSide === 'player' ? `Seu ${nextDefender.speciesName}` : nextDefender.speciesName;

  switch (vol.kind) {
    case 'confuse': {
      const min = vol.minTurns ?? 1;
      const max = vol.maxTurns ?? 4;
      const turns = randInt(min, max, rng);
      nextDefender = {
        ...nextDefender,
        volatiles: { ...nextDefender.volatiles, confusedTurns: turns },
      };
      messages.push(`${defenderLabel} ficou confuso!`);
      break;
    }
    case 'flinch': {
      const acted = defenderSide === 'player' ? turnFlags?.playerActed : turnFlags?.enemyActed;
      if (!acted) {
        nextDefender = {
          ...nextDefender,
          volatiles: { ...nextDefender.volatiles, flinched: true },
        };
        messages.push(`${defenderLabel} recuou!`);
      }
      break;
    }
    case 'attract': {
      const attackerGender = attacker.gender ?? 'u';
      const defenderGender = defender.gender ?? 'u';
      const validGender =
        (attackerGender === 'm' && defenderGender === 'f') || (attackerGender === 'f' && defenderGender === 'm');
      if (!validGender) {
        messages.push('Não teve efeito!');
        break;
      }
      nextDefender = {
        ...nextDefender,
        volatiles: { ...nextDefender.volatiles, infatuatedBy: attackerSide },
      };
      messages.push(`${defenderLabel} ficou apaixonado!`);
      break;
    }
    case 'trap': {
      const min = vol.minTurns ?? 2;
      const max = vol.maxTurns ?? 5;
      const turns = randInt(min, max, rng);
      nextDefender = {
        ...nextDefender,
        volatiles: { ...nextDefender.volatiles, trapped: { turns, source: attackerSide, moveId: move.id } },
      };
      messages.push(`${defenderLabel} foi preso pelo ataque!`);
      break;
    }
    default:
      break;
  }

  return { attacker: nextAttacker, defender: nextDefender, messages };
};

const applyMoveToTarget = (
  battle: BattleState,
  attacker: BattlePokemon,
  defender: BattlePokemon,
  moveData: MoveData,
  attackerSide: 'player' | 'enemy',
  turnFlags: BattleState['turnFlags'],
  rng: () => number = Math.random,
): { attacker: BattlePokemon; defender: BattlePokemon; messages: string[] } => {
  let nextAttacker = attacker;
  let nextDefender = defender;
  const messages: string[] = [];

  const attackerLabel = attackerSide === 'player' ? `Seu ${attacker.speciesName}` : enemyLabel(battle, attacker);
  const targetLabel =
    attackerSide === 'player'
      ? battle.kind === 'wild'
        ? `${defender.speciesName} selvagem`
        : defender.speciesName
      : defender.speciesName;

  const baseAccuracy = moveData.accuracy ?? 100;
  const hitResult = moveData.alwaysHits ? { hits: true } : rollForHit(baseAccuracy, attacker, defender);
  if (!hitResult.hits) {
    messages.push('Errou!');
    return { attacker: nextAttacker, defender: nextDefender, messages };
  }

  if (moveData.effect?.kind === 'stage') {
    const targetSelf = moveData.effect.target === 'self';
    const targetSide = targetSelf ? attackerSide : attackerSide === 'player' ? 'enemy' : 'player';
    if (targetSide === 'player') {
      const result = applyStageChange(nextAttacker, moveData.effect.stat, moveData.effect.delta);
      nextAttacker = result.pokemon;
      messages.push(result.message);
    } else {
      const result = applyStageChange(nextDefender, moveData.effect.stat, moveData.effect.delta);
      nextDefender = result.pokemon;
      messages.push(result.message);
    }
  }

  let typeEffectiveness = 1;
  let baseEffectiveness = 1;
  let overrideApplied = false;
  let damage = 0;
  let isCrit = false;

  if (moveData.power && moveData.power > 0) {
    const damageResult = computeDamage(nextAttacker, nextDefender, moveData, {
      battleState: battle,
      side: attackerSide,
      log: (msg) => {
        if (msg) {
          messages.push(msg);
        }
      },
      rng,
    });
    damage = damageResult.damage;
    typeEffectiveness = damageResult.typeEffectiveness;
    baseEffectiveness = damageResult.baseEffectiveness;
    overrideApplied = damageResult.overrideApplied;
    isCrit = damageResult.isCrit;
  }

  const abilityImmune =
    moveData.power && moveData.power > 0 && overrideApplied && baseEffectiveness > 0 && typeEffectiveness === 0;

  if (abilityImmune) {
    const defenderHandlers = getAbilityHandlers(defender.abilityId);
    const result = defenderHandlers.onImmuneHit?.({
      battleState: battle,
      attacker: nextAttacker,
      defender: nextDefender,
      move: moveData,
      side: attackerSide,
      baseEffectiveness,
      finalEffectiveness: typeEffectiveness,
      log: (msg) => {
        if (msg) {
          messages.push(msg);
        }
      },
      rng,
    });

    if (result?.attacker) {
      nextAttacker = result.attacker;
    }
    if (result?.defender) {
      nextDefender = result.defender;
    }
  }

  if (damage > 0) {
    const appliedDamage = Math.min(damage, nextDefender.currentHp);
    nextDefender = { ...nextDefender, currentHp: Math.max(0, nextDefender.currentHp - appliedDamage) };
    messages.push(`${targetLabel} sofreu ${appliedDamage} de dano.`);
  }

  if (moveData.power && moveData.power > 0) {
    if (isCrit) {
      messages.push('Um acerto crítico!');
    }

    if (typeEffectiveness === 0) {
      messages.push('Não afeta...');
    } else if (typeEffectiveness > 1) {
      messages.push('É super efetivo!');
    } else if (typeEffectiveness < 1) {
      messages.push('Não é muito efetivo...');
    }
  }

  if (moveData.status) {
    const chance = moveData.statusChance ?? 1;
    const statusResult = tryApplyStatus(nextAttacker, nextDefender, moveData.status, chance, moveData.name, {
      turns: moveData.statusTurns,
      targetLabel,
      rng,
    });
    nextDefender = statusResult.target;
    messages.push(...statusResult.messages);
  }

  if (moveData.effect?.kind === 'leechSeed' && nextDefender.currentHp > 0) {
    const seedResult = tryApplyLeechSeed(nextDefender, attackerSide, battle.kind);
    nextDefender = seedResult.target;
    messages.push(...seedResult.messages);
  }

  if (moveData.makesContact && hitResult.hits) {
    const defenderHandlers = getAbilityHandlers(defender.abilityId);
    const result = defenderHandlers.onAfterDamaged?.({
      battleState: battle,
      attacker: nextAttacker,
      defender: nextDefender,
      move: moveData,
      side: attackerSide,
      log: (msg) => {
        if (msg) {
          messages.push(msg);
        }
      },
      rng,
    });

    if (result?.attacker) {
      nextAttacker = result.attacker;
    }
    if (result?.defender) {
      nextDefender = result.defender;
    }
  }

  const finalEffectiveness = moveData.power && moveData.power > 0 ? typeEffectiveness : 1;
  if (hitResult.hits && nextDefender.currentHp > 0) {
    const volatileResult = applyOnHitVolatiles(
      battle,
      nextAttacker,
      nextDefender,
      moveData,
      attackerSide,
      turnFlags,
      finalEffectiveness,
      rng,
    );
    nextAttacker = volatileResult.attacker;
    nextDefender = volatileResult.defender;
    messages.push(...volatileResult.messages);
  }

  if (moveData.recoilFraction && moveData.recoilFraction > 0) {
    const recoil = Math.floor(nextAttacker.maxHp * moveData.recoilFraction);
    if (recoil > 0) {
      const nextHp = Math.max(0, nextAttacker.currentHp - recoil);
      nextAttacker = { ...nextAttacker, currentHp: nextHp };
      messages.push(`O recuo feriu ${attackerLabel}! (-${recoil})`);
    }
  }

  return { attacker: nextAttacker, defender: nextDefender, messages };
};

const firstAlivePartyIndex = (party: PartyPokemon[], excludeIndex?: number): number =>
  party.findIndex((member, idx) => member.currentHp > 0 && idx !== excludeIndex);

const consumeItem = (inventory: Inventory, itemId: ItemId): Inventory => {
  const current = inventory[itemId] ?? 0;
  if (current <= 0) {
    return inventory;
  }

  return {
    ...inventory,
    [itemId]: current - 1,
  };
};

const createPartyPokemonFromBattle = (pokemon: BattlePokemon): PartyPokemon => {
  const genetics = resolveGenetics(pokemon);

  return {
    id: `wild-${pokemon.speciesId}-${Date.now()}`,
    speciesId: pokemon.speciesId,
    speciesName: pokemon.speciesName,
    level: pokemon.level,
    currentHp: Math.max(pokemon.currentHp, 1),
    maxHp: pokemon.maxHp,
    moves: normalizeMoveSlots(pokemon.moves),
    xp: 0,
    status: pokemon.status ?? 'none',
    statusTurns: pokemon.statusTurns,
    abilityId: pokemon.abilityId,
    abilitySlot: pokemon.abilitySlot,
    ivs: genetics.ivs,
    evs: genetics.evs,
    natureId: genetics.natureId,
    gender: pokemon.gender ?? 'u',
  };
};

const handlePlayerFaint = (
  state: GameState,
  battle: BattleState,
  playerPokemon: BattlePokemon,
  log: string[],
  inventory?: Inventory,
): GameState => {
  const syncedParty = updatePartyMemberFromBattle(state.party, battle.playerActiveIndex, playerPokemon);
  const nextAlive = firstAlivePartyIndex(syncedParty, battle.playerActiveIndex);

  if (nextAlive < 0) {
    return {
      ...state,
      party: syncedParty,
      battle: null,
      mode: 'story',
      currentSceneId: battle.returnSceneId,
      inventory: inventory ?? state.inventory,
    };
  }

  const forcedBattle: BattleState = {
    ...battle,
    player: { ...battle.player, pokemon: playerPokemon },
    log,
    phase: 'FORCED_SWITCH',
    turnFlags: { playerActed: false, enemyActed: false },
  };

  return {
    ...state,
    party: syncedParty,
    battle: forcedBattle,
    inventory: inventory ?? state.inventory,
  };
};

const enemyTurn = (
  battle: BattleState,
  playerPokemon: BattlePokemon,
  enemyPokemon: BattlePokemon,
  log: string[],
): { playerPokemon: BattlePokemon; enemyPokemon: BattlePokemon; log: string[]; turnFlags: BattleState['turnFlags'] } => {
  let updatedLog = log;
  const turnFlags: BattleState['turnFlags'] = {
    playerActed: battle.turnFlags?.playerActed ?? false,
    enemyActed: battle.turnFlags?.enemyActed ?? false,
  };

  const statusResult = canAct(enemyPokemon);
  enemyPokemon = statusResult.pokemon;
  updatedLog = appendLogs(updatedLog, statusResult.messages);

  if (!statusResult.canAct) {
    return { playerPokemon, enemyPokemon, log: updatedLog, turnFlags: { ...turnFlags, enemyActed: true } };
  }

  const volResult = canActVolatiles(battle, enemyPokemon, playerPokemon, 'enemy');
  enemyPokemon = volResult.pokemon;
  playerPokemon = volResult.opponent;
  updatedLog = appendLogs(updatedLog, volResult.messages);

  if (!volResult.canAct) {
    return { playerPokemon, enemyPokemon, log: updatedLog, turnFlags: { ...turnFlags, enemyActed: true } };
  }

  const enemyMoveIndex = chooseEnemyMove(enemyPokemon, movesDb);
  const isStruggle = enemyMoveIndex === 'struggle' || !hasUsableMoves(enemyPokemon.moves);
  const enemySlot = typeof enemyMoveIndex === 'number' ? enemyPokemon.moves[enemyMoveIndex] : undefined;
  const enemyMove = isStruggle ? STRUGGLE_MOVE : enemySlot ? movesDb.get(enemySlot.id) : null;

  if (!enemyMove) {
    return { playerPokemon, enemyPokemon, log: updatedLog, turnFlags: { ...turnFlags, enemyActed: true } };
  }

  const enemyName = enemyLabel(battle, enemyPokemon);
  if (isStruggle) {
    updatedLog = appendLog(updatedLog, `${enemyName} não tem PP! ${enemyName} usou Struggle!`);
  } else if (!enemySlot || enemySlot.currentPp <= 0) {
    updatedLog = appendLog(updatedLog, `${enemyName} está sem PP!`);
    return { playerPokemon, enemyPokemon, log: updatedLog, turnFlags: { ...turnFlags, enemyActed: true } };
  } else {
    updatedLog = appendLog(updatedLog, `${enemyName} usou ${enemyMove.name}!`);
  }

  const updatedEnemyMoves = isStruggle
    ? enemyPokemon.moves
    : enemyPokemon.moves.map((slot, idx) =>
        idx === enemyMoveIndex ? { ...slot, currentPp: Math.max(0, slot.currentPp - 1) } : slot,
      );
  const enemyWithConsumedPp = { ...enemyPokemon, moves: updatedEnemyMoves };

  const moveResult = applyMoveToTarget(battle, enemyWithConsumedPp, playerPokemon, enemyMove, 'enemy', turnFlags, Math.random);
  const updatedPlayer = moveResult.defender;
  const updatedEnemy = moveResult.attacker;

  updatedLog = appendLogs(updatedLog, moveResult.messages);

  if (updatedPlayer.currentHp <= 0) {
    updatedLog = appendLog(updatedLog, `Seu ${updatedPlayer.speciesName} desmaiou!`);
  }

  if (updatedEnemy.currentHp <= 0) {
    updatedLog = appendLog(updatedLog, `${enemyName} desmaiou!`);
  }

  return {
    playerPokemon: updatedPlayer,
    enemyPokemon: updatedEnemy,
    log: updatedLog,
    turnFlags: { ...turnFlags, enemyActed: true },
  };
};

export const trainerPromptChooseNoSwitch = (state: GameState): GameState => {
  const battle = state.battle;
  if (!battle || battle.kind !== 'trainer' || battle.phase !== 'TRAINER_SEND_PROMPT') {
    return state;
  }

  const nextIndex = battle.pendingEnemySendIndex;
  if (nextIndex === undefined) {
    return state;
  }

  const { battle: updatedBattle } = sendTrainerPokemon(battle, nextIndex, battle.log);
  return { ...state, battle: updatedBattle };
};

export const trainerPromptChooseSwitch = (state: GameState): GameState => {
  const battle = state.battle;
  if (!battle || battle.kind !== 'trainer' || battle.phase !== 'TRAINER_SEND_PROMPT') {
    return state;
  }

  const nextIndex = battle.pendingEnemySendIndex;
  if (nextIndex === undefined) {
    return state;
  }

  const updatedBattle: BattleState = {
    ...battle,
    phase: 'CHOOSING_SWITCH',
    freeSwitchBeforeEnemySend: true,
  };

  return { ...state, battle: updatedBattle };
};

const updatePartyMemberFromBattle = (
  party: PartyPokemon[],
  index: number | undefined,
  battlePokemon: BattlePokemon,
): PartyPokemon[] => {
  if (index === undefined || index < 0 || index >= party.length) {
    return party;
  }

  const updated = [...party];
  const existing = updated[index];
  if (!existing) {
    return party;
  }

  updated[index] = {
    ...existing,
    currentHp: Math.min(battlePokemon.currentHp, battlePokemon.maxHp),
    maxHp: battlePokemon.maxHp,
    status: battlePokemon.status,
    statusTurns: battlePokemon.statusTurns,
    moves: normalizeMoveSlots(battlePokemon.moves),
    gender: existing.gender ?? battlePokemon.gender,
  };
  return updated;
};

const calculateWildXpReward = (enemyLevel: number): number => enemyLevel * 20;

export const startWildBattle = (
  state: GameState,
  enemySpeciesId: SpeciesId,
  enemyLevel: number,
  returnSceneId: string,
): GameState => {
  const activeIndex = state.party.findIndex((member) => member.currentHp > 0);
  if (activeIndex < 0) {
    return state;
  }

  const playerMember = state.party[activeIndex];
  if (!playerMember) {
    return state;
  }
  const playerBattlePokemon = createBattlePokemonFromParty(playerMember);
  const enemyPokemon = createBattlePokemonFromSpecies(enemySpeciesId, enemyLevel);

  if (!playerBattlePokemon || !enemyPokemon) {
    return state;
  }

  const battle: BattleState = {
    id: `battle-${Date.now()}`,
    kind: 'wild',
    phase: 'CHOOSING_ACTION',
    playerActiveIndex: activeIndex,
    player: {
      pokemon: playerBattlePokemon,
      partyIndex: activeIndex,
    },
    enemy: {
      pokemon: enemyPokemon,
    },
    turnCount: 1,
    enemyTeam: [enemyPokemon],
    enemyActiveIndex: 0,
    pendingEnemySendIndex: undefined,
    freeSwitchBeforeEnemySend: false,
    playerMoves: buildMoveOptions(playerBattlePokemon.moves),
    log: [`Um ${enemyPokemon.speciesName} selvagem apareceu!`],
    escapeAttempts: 0,
    returnSceneId,
    turnFlags: { playerActed: false, enemyActed: false },
  };

  const withAbilities = applySwitchInAbility(applySwitchInAbility(battle, 'player'), 'enemy');

  const withSeen = markPokedexSeen(state, enemySpeciesId);

  return {
    ...withSeen,
    mode: 'battle',
    battle: withAbilities,
  };
};

export const startTrainerBattle = (state: GameState, trainerId: string, returnSceneId: string): GameState => {
  const trainer = fireRedTrainersById[trainerId];
  if (!trainer) {
    return state;
  }

  const activeIndex = state.party.findIndex((member) => member.currentHp > 0);
  if (activeIndex < 0) {
    return state;
  }

  const playerMember = state.party[activeIndex];
  const trainerLead = trainer.team[0];
  if (!playerMember || !trainerLead) {
    return state;
  }

  const playerBattlePokemon = createBattlePokemonFromParty(playerMember);
  const enemyPokemon = createBattlePokemonFromTrainerMon(trainerLead.speciesId, trainerLead.level, trainerLead.moves);
  const enemyTeam = trainer.team
    .map((member) => createBattlePokemonFromTrainerMon(member.speciesId, member.level, member.moves))
    .filter((mon): mon is BattlePokemon => Boolean(mon));

  if (!playerBattlePokemon || !enemyPokemon || !enemyTeam.length) {
    return state;
  }

  const enemyActiveIndex = findNextAliveEnemyIndex(enemyTeam);
  const enemyLead = (enemyActiveIndex >= 0 ? enemyTeam[enemyActiveIndex] : enemyTeam[0])!;

  const battle: BattleState = {
    id: `battle-${Date.now()}`,
    kind: 'trainer',
    phase: 'CHOOSING_ACTION',
    playerActiveIndex: activeIndex,
    player: {
      pokemon: playerBattlePokemon,
      partyIndex: activeIndex,
    },
    enemy: {
      pokemon: enemyLead,
    },
    turnCount: 1,
    enemyTeam,
    enemyActiveIndex: enemyActiveIndex >= 0 ? enemyActiveIndex : 0,
    pendingEnemySendIndex: undefined,
    freeSwitchBeforeEnemySend: false,
    playerMoves: buildMoveOptions(playerBattlePokemon.moves),
    log: [`${trainer.name} desafiou você!`],
    escapeAttempts: 0,
    returnSceneId,
    trainerId: trainer.id,
    trainerName: trainer.name,
    rewardMoney: trainer.rewardMoney,
    turnFlags: { playerActed: false, enemyActed: false },
  };

  const withAbilities = applySwitchInAbility(applySwitchInAbility(battle, 'player'), 'enemy');

  const withSeen = markPokedexSeen(state, enemyPokemon.speciesId);

  return {
    ...withSeen,
    mode: 'battle',
    battle: withAbilities,
  };
};

const concludeBattleVictory = (state: GameState, battle: BattleState): GameState => {
  if (battle.playerActiveIndex === undefined) {
    return state;
  }

  const updatedParty = updatePartyMemberFromBattle(state.party, battle.playerActiveIndex, battle.player.pokemon);
  const partyMember = updatedParty[battle.playerActiveIndex];
  if (!partyMember) {
    return state;
  }

  const winner = grantXp(partyMember, calculateWildXpReward(battle.enemy.pokemon.level));
  updatedParty[battle.playerActiveIndex] = winner;

  const rewardMoney = battle.kind === 'trainer' ? battle.rewardMoney ?? 0 : 0;
  const defeatedTrainers = battle.kind === 'trainer' && battle.trainerId
    ? { ...state.defeatedTrainers, [battle.trainerId]: true }
    : state.defeatedTrainers;

  let log = battle.log;
  let workingState: GameState = {
    ...state,
    party: updatedParty,
    money: state.money + rewardMoney,
    defeatedTrainers,
    currentSceneId: battle.returnSceneId,
  };

  if (winner.level > partyMember.level) {
    log = appendLog(log, `${winner.speciesName} subiu para o nível ${winner.level}!`);

    workingState = enqueueLevelUpMoves(workingState, battle.playerActiveIndex, partyMember.level, winner.level, 'story');
    const learnQueueResult = processMoveLearnQueue(workingState);
    workingState = learnQueueResult.state;
    if (learnQueueResult.messages.length) {
      log = learnQueueResult.messages.reduce((acc, message) => appendLog(acc, message), log);
    }
    if (learnQueueResult.waitingForChoice) {
      return {
        ...workingState,
        battle: { ...battle, log },
      };
    }
  }

  const currentMember = workingState.party[battle.playerActiveIndex];
  if (currentMember) {
    const evolutionTarget = getLevelEvolution(currentMember.speciesId, currentMember.level);
    if (evolutionTarget) {
      const targetSpecies = getSpecies(evolutionTarget);
      const message = targetSpecies
        ? `Seu ${currentMember.speciesName} está evoluindo para ${targetSpecies.name}!`
        : 'Seu Pokémon está evoluindo!';

      return {
        ...workingState,
        battle: null,
        mode: 'evolution',
        pendingEvolution: {
          partyIndex: battle.playerActiveIndex,
          from: currentMember.speciesId,
          to: evolutionTarget,
          returnMode: 'story',
        },
        uiMessage: message,
        uiMessageLog: [...(workingState.uiMessageLog ?? []), message],
        currentSceneId: battle.returnSceneId,
      };
    }
  }

  return {
    ...workingState,
    battle: null,
    mode: 'story',
    currentSceneId: battle.returnSceneId,
    money: workingState.money,
    defeatedTrainers,
  };
};

const concludeCapture = (state: GameState, battle: BattleState): GameState => {
  const syncedParty = updatePartyMemberFromBattle(state.party, battle.playerActiveIndex, battle.player.pokemon);
  const caught = createPartyPokemonFromBattle(battle.enemy.pokemon);

  if (syncedParty.length < MAX_PARTY_SIZE) {
    return {
      ...markPokedexCaught(state, battle.enemy.pokemon.speciesId),
      party: [...syncedParty, caught],
      battle: null,
      mode: 'story',
      currentSceneId: battle.returnSceneId,
    };
  }

  return {
    ...markPokedexCaught(state, battle.enemy.pokemon.speciesId),
    party: syncedParty,
    box: [...state.box, caught],
    battle: null,
    mode: 'story',
    currentSceneId: battle.returnSceneId,
  };
};

const resolveEndOfTurn = (
  state: GameState,
  battle: BattleState,
  playerPokemon: BattlePokemon,
  enemyPokemon: BattlePokemon,
  log: string[],
  inventory?: Inventory,
): GameState => {
  let updatedLog = log;
  let nextPlayer = playerPokemon;
  let nextEnemy = enemyPokemon;

  const resetTurnVolatiles = (pokemon: BattlePokemon): BattlePokemon => {
    if (!pokemon.volatiles || pokemon.volatiles.flinched === undefined) {
      return pokemon;
    }
    const { flinched, ...rest } = pokemon.volatiles;
    return { ...pokemon, volatiles: rest };
  };

  updatedLog = appendLog(updatedLog, `— Fim do turno ${battle.turnCount ?? 1} —`);

  const playerStatus = applyEndOfTurnStatus(nextPlayer, `Seu ${nextPlayer.speciesName}`);
  nextPlayer = playerStatus.pokemon;
  updatedLog = appendLogs(updatedLog, playerStatus.messages);

  const enemyStatus = applyEndOfTurnStatus(nextEnemy, enemyLabel(battle, nextEnemy));
  nextEnemy = enemyStatus.pokemon;
  updatedLog = appendLogs(updatedLog, enemyStatus.messages);

  const volatileResult = applyEndOfTurnVolatiles({
    ...battle,
    player: { ...battle.player, pokemon: nextPlayer },
    enemy: { ...battle.enemy, pokemon: nextEnemy },
  });
  nextPlayer = volatileResult.playerPokemon;
  nextEnemy = volatileResult.enemyPokemon;
  updatedLog = appendLogs(updatedLog, volatileResult.messages);

  nextPlayer = resetTurnVolatiles(nextPlayer);
  nextEnemy = resetTurnVolatiles(nextEnemy);
  const nextTurnFlags: BattleState['turnFlags'] = { playerActed: false, enemyActed: false };

  const runEndTurnAbility = (pokemon: BattlePokemon, side: 'player' | 'enemy'): BattlePokemon => {
    if (pokemon.currentHp <= 0) {
      return pokemon;
    }

    const handlers = getAbilityHandlers(pokemon.abilityId);
    if (!handlers.onEndTurn) {
      return pokemon;
    }

    const logMessage = (message: string) => {
      if (message) {
        updatedLog = appendLog(updatedLog, message);
      }
    };

    const result = handlers.onEndTurn({
      battleState: {
        ...battle,
        player: { ...battle.player, pokemon: nextPlayer },
        enemy: { ...battle.enemy, pokemon: nextEnemy },
      },
      pokemon,
      side,
      log: logMessage,
      rng: Math.random,
    });

    return result ?? pokemon;
  };

  const enemyName = enemyLabel(battle, nextEnemy);
  const preAbilityEnemyTeam = updateEnemyTeamMember(battle.enemyTeam, battle.enemyActiveIndex, nextEnemy);

  if (nextEnemy.currentHp <= 0) {
    updatedLog = appendLog(updatedLog, `${enemyName} desmaiou!`);

    const nextIndex = findNextAliveEnemyIndex(preAbilityEnemyTeam);
    if (battle.kind === 'trainer' && nextIndex >= 0) {
      const promptBattle: BattleState = {
        ...battle,
        player: { ...battle.player, pokemon: nextPlayer },
        enemy: { ...battle.enemy, pokemon: nextEnemy },
        enemyTeam: preAbilityEnemyTeam,
        enemyActiveIndex: battle.enemyActiveIndex,
        pendingEnemySendIndex: nextIndex,
        phase: 'TRAINER_SEND_PROMPT',
        log: updatedLog,
        turnCount: (battle.turnCount ?? 1) + 1,
        playerMoves: buildMoveOptions(nextPlayer.moves),
        turnFlags: nextTurnFlags,
      };
      const updatedParty = updatePartyMemberFromBattle(state.party, battle.playerActiveIndex, nextPlayer);
      return { ...state, battle: promptBattle, party: updatedParty, inventory: inventory ?? state.inventory };
    }

    updatedLog = appendLog(updatedLog, 'Vitória!');
    const finishedBattle: BattleState = {
      ...battle,
      player: { ...battle.player, pokemon: nextPlayer },
      enemy: { ...battle.enemy, pokemon: nextEnemy },
      enemyTeam: preAbilityEnemyTeam,
      pendingEnemySendIndex: undefined,
      freeSwitchBeforeEnemySend: false,
      log: updatedLog,
      turnCount: (battle.turnCount ?? 1) + 1,
      phase: 'FINISHED',
      playerMoves: buildMoveOptions(nextPlayer.moves),
      turnFlags: nextTurnFlags,
    };
    return concludeBattleVictory({ ...state, battle: finishedBattle }, finishedBattle);
  }

  if (nextPlayer.currentHp <= 0) {
    updatedLog = appendLog(updatedLog, `Seu ${nextPlayer.speciesName} desmaiou!`);
    const residualBattle: BattleState = {
      ...battle,
      player: { ...battle.player, pokemon: nextPlayer },
      enemy: { ...battle.enemy, pokemon: nextEnemy },
      log: updatedLog,
      turnCount: (battle.turnCount ?? 1) + 1,
      turnFlags: nextTurnFlags,
    };
    return handlePlayerFaint({ ...state, inventory: inventory ?? state.inventory }, residualBattle, nextPlayer, updatedLog, inventory);
  }

  nextPlayer = runEndTurnAbility(nextPlayer, 'player');
  nextEnemy = runEndTurnAbility(nextEnemy, 'enemy');

  const nextEnemyTeam = updateEnemyTeamMember(battle.enemyTeam, battle.enemyActiveIndex, nextEnemy);

  const updatedBattle: BattleState = {
    ...battle,
    player: { ...battle.player, pokemon: nextPlayer },
    enemy: { ...battle.enemy, pokemon: nextEnemy },
    enemyTeam: nextEnemyTeam,
    log: updatedLog,
    turnCount: (battle.turnCount ?? 1) + 1,
    phase: 'CHOOSING_ACTION',
    playerMoves: buildMoveOptions(nextPlayer.moves),
    turnFlags: nextTurnFlags,
  };

  const updatedParty = updatePartyMemberFromBattle(state.party, battle.playerActiveIndex, nextPlayer);

  return {
    ...state,
    battle: updatedBattle,
    party: updatedParty,
    inventory: inventory ?? state.inventory,
  };
};

export const playerTryRun = (state: GameState): GameState => {
  if (state.mode !== 'battle' || !state.battle) {
    return state;
  }

  const battle = state.battle;
  if (battle.phase === 'FINISHED') {
    return state;
  }

  let playerPokemon = cloneBattlePokemon(battle.player.pokemon);
  let enemyPokemon = cloneBattlePokemon(battle.enemy.pokemon);
  let log = [...battle.log];

  const escapeCheck = canAttemptEscape(battle, playerPokemon, enemyPokemon);
  if (!escapeCheck.allowed) {
    if (escapeCheck.message) {
      log = appendLog(log, escapeCheck.message);
    }
    return { ...state, battle: { ...battle, log } };
  }

  const attemptCount = battle.escapeAttempts ?? 0;
  log = appendLog(log, 'Você tentou fugir!');

  let escaped = false;
  if (escapeCheck.autoSuccess) {
    escaped = true;
    if (escapeCheck.message) {
      log = appendLog(log, escapeCheck.message);
    }
  } else {
    const playerSpeed = getEffectiveSpeed(playerPokemon);
    const enemySpeed = getEffectiveSpeed(enemyPokemon);
    const chance = Math.floor((playerSpeed * 128) / Math.max(1, enemySpeed)) + 30 * attemptCount;
    const roll = Math.floor(Math.random() * 256);
    escaped = chance > 255 || roll < chance;
  }

  if (escaped) {
    log = appendLog(log, 'Você fugiu com sucesso!');
    const updatedParty = updatePartyMemberFromBattle(state.party, battle.playerActiveIndex, playerPokemon);
    return {
      ...state,
      party: updatedParty,
      battle: null,
      mode: 'story',
      currentSceneId: battle.returnSceneId,
    };
  }

  log = appendLog(log, 'Não conseguiu fugir!');
  const turnFlags: BattleState['turnFlags'] = {
    playerActed: battle.turnFlags?.playerActed ?? false,
    enemyActed: battle.turnFlags?.enemyActed ?? false,
  };

  const battleWithFlags: BattleState = {
    ...battle,
    turnFlags: { ...turnFlags, playerActed: true },
    escapeAttempts: attemptCount + 1,
  };
  const enemyResult = enemyTurn(battleWithFlags, playerPokemon, enemyPokemon, log);
  playerPokemon = enemyResult.playerPokemon;
  enemyPokemon = enemyResult.enemyPokemon;
  log = enemyResult.log;

  const battleWithEnemyFlags: BattleState = { ...battleWithFlags, turnFlags: enemyResult.turnFlags };

  if (playerPokemon.currentHp <= 0) {
    return handlePlayerFaint(
      state,
      { ...battleWithEnemyFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } },
      playerPokemon,
      log,
    );
  }

  return resolveEndOfTurn(state, battleWithEnemyFlags, playerPokemon, enemyPokemon, log);
};

export const playerUseStruggle = (state: GameState): GameState => {
  if (state.mode !== 'battle' || !state.battle) {
    return state;
  }

  const battle = state.battle;
  let playerPokemon = cloneBattlePokemon(battle.player.pokemon);
  let enemyPokemon = cloneBattlePokemon(battle.enemy.pokemon);
  let log = [...battle.log];
  const turnFlags: BattleState['turnFlags'] = {
    playerActed: battle.turnFlags?.playerActed ?? false,
    enemyActed: battle.turnFlags?.enemyActed ?? false,
  };

  const statusResult = canAct(playerPokemon);
  playerPokemon = statusResult.pokemon;
  log = appendLogs(log, statusResult.messages);

  if (!statusResult.canAct) {
    const enemyResult = enemyTurn({ ...battle, turnFlags: { ...turnFlags, playerActed: true } }, playerPokemon, enemyPokemon, log);
    playerPokemon = enemyResult.playerPokemon;
    enemyPokemon = enemyResult.enemyPokemon;
    log = enemyResult.log;
    const battleWithFlags = { ...battle, turnFlags: enemyResult.turnFlags };

    if (playerPokemon.currentHp <= 0) {
      return handlePlayerFaint(state, { ...battleWithFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } }, playerPokemon, log);
    }

    return resolveEndOfTurn(state, battleWithFlags, playerPokemon, enemyPokemon, log);
  }

  const volResult = canActVolatiles(battle, playerPokemon, enemyPokemon, 'player');
  playerPokemon = volResult.pokemon;
  enemyPokemon = volResult.opponent;
  log = appendLogs(log, volResult.messages);

  if (!volResult.canAct) {
    const enemyResult = enemyTurn({ ...battle, turnFlags: { ...turnFlags, playerActed: true } }, playerPokemon, enemyPokemon, log);
    playerPokemon = enemyResult.playerPokemon;
    enemyPokemon = enemyResult.enemyPokemon;
    log = enemyResult.log;
    const battleWithFlags = { ...battle, turnFlags: enemyResult.turnFlags };

    if (playerPokemon.currentHp <= 0) {
      return handlePlayerFaint(state, { ...battleWithFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } }, playerPokemon, log);
    }

    return resolveEndOfTurn(state, battleWithFlags, playerPokemon, enemyPokemon, log);
  }

  const playerName = `Seu ${playerPokemon.speciesName}`;
  log = appendLog(log, `${playerName} não tem PP! ${playerName} usou Struggle!`);

  const playerMove = applyMoveToTarget(battle, playerPokemon, enemyPokemon, STRUGGLE_MOVE, 'player', turnFlags, Math.random);
  playerPokemon = playerMove.attacker;
  enemyPokemon = playerMove.defender;
  log = appendLogs(log, playerMove.messages);

  if (playerPokemon.currentHp <= 0 && enemyPokemon.currentHp > 0) {
    return handlePlayerFaint(state, { ...battle, enemy: { ...battle.enemy, pokemon: enemyPokemon } }, playerPokemon, log);
  }

  const enemyName = enemyLabel(battle, enemyPokemon);
  const nextEnemyTeam = updateEnemyTeamMember(battle.enemyTeam, battle.enemyActiveIndex, enemyPokemon);
  if (enemyPokemon.currentHp <= 0) {
    log = appendLog(log, `${enemyName} desmaiou!`);

    if (battle.kind === 'trainer') {
      const nextIndex = findNextAliveEnemyIndex(nextEnemyTeam);
      if (nextIndex >= 0) {
        const promptBattle: BattleState = {
          ...battle,
          enemy: { ...battle.enemy, pokemon: enemyPokemon },
          enemyTeam: nextEnemyTeam,
          enemyActiveIndex: battle.enemyActiveIndex,
          player: { ...battle.player, pokemon: playerPokemon },
          playerMoves: buildMoveOptions(playerPokemon.moves),
          log,
          pendingEnemySendIndex: nextIndex,
          phase: 'TRAINER_SEND_PROMPT',
          turnFlags: { playerActed: false, enemyActed: false },
        };
        const updatedParty = updatePartyMemberFromBattle(state.party, battle.playerActiveIndex, playerPokemon);
        return { ...state, battle: promptBattle, party: updatedParty };
      }
    }

    log = appendLog(log, 'Vitória!');
    const finishedBattle: BattleState = {
      ...battle,
      enemy: { ...battle.enemy, pokemon: enemyPokemon },
      enemyTeam: nextEnemyTeam,
      pendingEnemySendIndex: undefined,
      freeSwitchBeforeEnemySend: false,
      player: { ...battle.player, pokemon: playerPokemon },
      playerMoves: buildMoveOptions(playerPokemon.moves),
      log,
      phase: 'FINISHED',
      turnFlags: battle.turnFlags,
    };
    return concludeBattleVictory({ ...state, battle: finishedBattle }, finishedBattle);
  }

  const battleWithFlags: BattleState = { ...battle, turnFlags: { ...turnFlags, playerActed: true } };
  const enemyResult = enemyTurn(battleWithFlags, playerPokemon, enemyPokemon, log);
  playerPokemon = enemyResult.playerPokemon;
  enemyPokemon = enemyResult.enemyPokemon;
  log = enemyResult.log;

  const battleWithEnemyFlags: BattleState = { ...battleWithFlags, turnFlags: enemyResult.turnFlags };

  if (playerPokemon.currentHp <= 0) {
    return handlePlayerFaint(state, { ...battleWithEnemyFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } }, playerPokemon, log);
  }

  return resolveEndOfTurn(state, battleWithEnemyFlags, playerPokemon, enemyPokemon, log);
};

export const playerChooseMove = (state: GameState, moveId: MoveId): GameState => {
  if (state.mode !== 'battle' || !state.battle) {
    return state;
  }

  const battle = state.battle;
  if (!hasUsableMoves(battle.player.pokemon.moves)) {
    return playerUseStruggle(state);
  }

  const selectedMove = battle.playerMoves.find((move) => move.id === moveId);
  const moveSlot = selectedMove ? battle.player.pokemon.moves[selectedMove.slotIndex] : undefined;
  const moveData = selectedMove ? movesDb.get(selectedMove.id) : null;

  if (!selectedMove || !moveSlot || !moveData) {
    return state;
  }

  let playerPokemon = cloneBattlePokemon(battle.player.pokemon);
  let enemyPokemon = cloneBattlePokemon(battle.enemy.pokemon);
  let log = [...battle.log];
  const turnFlags: BattleState['turnFlags'] = {
    playerActed: battle.turnFlags?.playerActed ?? false,
    enemyActed: battle.turnFlags?.enemyActed ?? false,
  };

  const statusResult = canAct(playerPokemon);
  playerPokemon = statusResult.pokemon;
  log = appendLogs(log, statusResult.messages);

  if (!statusResult.canAct) {
    const enemyResult = enemyTurn({ ...battle, turnFlags: { ...turnFlags, playerActed: true } }, playerPokemon, enemyPokemon, log);
    playerPokemon = enemyResult.playerPokemon;
    enemyPokemon = enemyResult.enemyPokemon;
    log = enemyResult.log;
    const battleWithFlags = { ...battle, turnFlags: enemyResult.turnFlags };

    if (playerPokemon.currentHp <= 0) {
      return handlePlayerFaint(state, { ...battleWithFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } }, playerPokemon, log);
    }

    return resolveEndOfTurn(state, battleWithFlags, playerPokemon, enemyPokemon, log);
  }

  const volResult = canActVolatiles(battle, playerPokemon, enemyPokemon, 'player');
  playerPokemon = volResult.pokemon;
  enemyPokemon = volResult.opponent;
  log = appendLogs(log, volResult.messages);

  if (!volResult.canAct) {
    const enemyResult = enemyTurn({ ...battle, turnFlags: { ...turnFlags, playerActed: true } }, playerPokemon, enemyPokemon, log);
    playerPokemon = enemyResult.playerPokemon;
    enemyPokemon = enemyResult.enemyPokemon;
    log = enemyResult.log;
    const battleWithFlags = { ...battle, turnFlags: enemyResult.turnFlags };

    if (playerPokemon.currentHp <= 0) {
      return handlePlayerFaint(state, { ...battleWithFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } }, playerPokemon, log);
    }

    return resolveEndOfTurn(state, battleWithFlags, playerPokemon, enemyPokemon, log);
  }

  if (moveSlot.currentPp <= 0) {
    log = appendLog(log, `${playerPokemon.speciesName} está sem PP para ${selectedMove.name}!`);
    const battleWithFlags: BattleState = { ...battle, turnFlags: { ...turnFlags, playerActed: true } };
    const enemyResult = enemyTurn(battleWithFlags, playerPokemon, enemyPokemon, log);
    playerPokemon = enemyResult.playerPokemon;
    enemyPokemon = enemyResult.enemyPokemon;
    log = enemyResult.log;

    const battleWithEnemyFlags: BattleState = { ...battleWithFlags, turnFlags: enemyResult.turnFlags };

    if (playerPokemon.currentHp <= 0) {
      return handlePlayerFaint(state, { ...battleWithEnemyFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } }, playerPokemon, log);
    }

    return resolveEndOfTurn(state, battleWithEnemyFlags, playerPokemon, enemyPokemon, log);
  } else {
    const updatedMoves = playerPokemon.moves.map((slot, idx) =>
      idx === selectedMove.slotIndex ? { ...slot, currentPp: Math.max(0, slot.currentPp - 1) } : slot,
    );
    playerPokemon = { ...playerPokemon, moves: updatedMoves };

    log = appendLog(log, `Seu ${playerPokemon.speciesName} usou ${selectedMove.name}!`);
    const playerMove = applyMoveToTarget(battle, playerPokemon, enemyPokemon, moveData, 'player', turnFlags, Math.random);
    playerPokemon = playerMove.attacker;
    enemyPokemon = playerMove.defender;
    log = appendLogs(log, playerMove.messages);
  }

  if (playerPokemon.currentHp <= 0 && enemyPokemon.currentHp > 0) {
    return handlePlayerFaint(state, { ...battle, enemy: { ...battle.enemy, pokemon: enemyPokemon } }, playerPokemon, log);
  }

  const enemyName = enemyLabel(battle, enemyPokemon);
  const nextEnemyTeam = updateEnemyTeamMember(battle.enemyTeam, battle.enemyActiveIndex, enemyPokemon);
  if (enemyPokemon.currentHp <= 0) {
    log = appendLog(log, `${enemyName} desmaiou!`);

    if (battle.kind === 'trainer') {
      const nextIndex = findNextAliveEnemyIndex(nextEnemyTeam);
      if (nextIndex >= 0) {
        const promptBattle: BattleState = {
          ...battle,
          enemy: { ...battle.enemy, pokemon: enemyPokemon },
          enemyTeam: nextEnemyTeam,
          enemyActiveIndex: battle.enemyActiveIndex,
          player: { ...battle.player, pokemon: playerPokemon },
          playerMoves: buildMoveOptions(playerPokemon.moves),
          log,
          pendingEnemySendIndex: nextIndex,
          phase: 'TRAINER_SEND_PROMPT',
          turnFlags: { playerActed: false, enemyActed: false },
        };
        const updatedParty = updatePartyMemberFromBattle(state.party, battle.playerActiveIndex, playerPokemon);
        return { ...state, battle: promptBattle, party: updatedParty };
      }
    }

    log = appendLog(log, 'Vitória!');
    const finishedBattle: BattleState = {
      ...battle,
      enemy: { ...battle.enemy, pokemon: enemyPokemon },
      enemyTeam: nextEnemyTeam,
      pendingEnemySendIndex: undefined,
      freeSwitchBeforeEnemySend: false,
      player: { ...battle.player, pokemon: playerPokemon },
      playerMoves: buildMoveOptions(playerPokemon.moves),
      log,
      phase: 'FINISHED',
      turnFlags: battle.turnFlags,
    };
    return concludeBattleVictory({ ...state, battle: finishedBattle }, finishedBattle);
  }

  const battleWithFlags: BattleState = { ...battle, turnFlags: { ...turnFlags, playerActed: true } };
  const enemyResult = enemyTurn(battleWithFlags, playerPokemon, enemyPokemon, log);
  playerPokemon = enemyResult.playerPokemon;
  enemyPokemon = enemyResult.enemyPokemon;
  log = enemyResult.log;

  const battleWithEnemyFlags: BattleState = { ...battleWithFlags, turnFlags: enemyResult.turnFlags };

  if (playerPokemon.currentHp <= 0) {
    return handlePlayerFaint(state, { ...battleWithEnemyFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } }, playerPokemon, log);
  }

  return resolveEndOfTurn(state, battleWithEnemyFlags, playerPokemon, enemyPokemon, log);
};

export const playerUseItem = (state: GameState, itemId: ItemId): GameState => {
  if (state.mode !== 'battle' || !state.battle) {
    return state;
  }

  const battle = state.battle;
  const item = getItemDefinition(itemId);
  const available = state.inventory[itemId] ?? 0;
  let log = [...battle.log];

  if (!item) {
    return state;
  }

  if (available <= 0) {
    log = appendLog(log, `Você não tem mais ${item.name}.`);
    return {
      ...state,
      battle: { ...battle, log },
    };
  }

  let inventory = consumeItem(state.inventory, itemId);
  let playerPokemon = cloneBattlePokemon(battle.player.pokemon);
  let enemyPokemon = cloneBattlePokemon(battle.enemy.pokemon);
  const turnFlags: BattleState['turnFlags'] = {
    playerActed: battle.turnFlags?.playerActed ?? false,
    enemyActed: battle.turnFlags?.enemyActed ?? false,
  };

  if (item.kind === 'heal_hp') {
    const heal = applyHealingItem(playerPokemon, item);
    log = appendLog(log, `Você usou ${item.name}!`);

    if (!heal.applied) {
      log = appendLog(log, 'Mas não fez efeito.');
      // do not consume if nothing happened
      inventory = state.inventory;
      return {
        ...state,
        battle: { ...battle, log },
      };
    }

    playerPokemon.currentHp = Math.min(playerPokemon.currentHp + heal.amount, playerPokemon.maxHp);
    log = appendLog(log, `HP restaurado em ${heal.amount}.`);

    const battleWithFlags: BattleState = { ...battle, turnFlags: { ...turnFlags, playerActed: true } };
    const enemyResult = enemyTurn(battleWithFlags, playerPokemon, enemyPokemon, log);
    playerPokemon = enemyResult.playerPokemon;
    enemyPokemon = enemyResult.enemyPokemon;
    log = enemyResult.log;

    const battleWithEnemyFlags: BattleState = { ...battleWithFlags, turnFlags: enemyResult.turnFlags };

    if (playerPokemon.currentHp <= 0) {
      return handlePlayerFaint(
        { ...state, inventory },
        { ...battleWithEnemyFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } },
        playerPokemon,
        log,
        inventory,
      );
    }

    return resolveEndOfTurn({ ...state, inventory }, battleWithEnemyFlags, playerPokemon, enemyPokemon, log, inventory);
  }

  if (item.kind === 'heal_status') {
    log = appendLog(log, `Você usou ${item.name}!`);
    if (!item.statusType) {
      log = appendLog(log, 'Mas não fez efeito.');
      return { ...state, battle: { ...battle, log }, inventory: state.inventory };
    }

    if (playerPokemon.status !== item.statusType) {
      log = appendLog(log, 'Mas não fez efeito.');
      // do not consume if nothing happened
      inventory = state.inventory;
      return { ...state, battle: { ...battle, log } };
    }

    playerPokemon = { ...playerPokemon, status: 'none', statusTurns: undefined };
    log = appendLog(log, `${playerPokemon.speciesName} se curou!`);

    const battleWithFlags: BattleState = { ...battle, turnFlags: { ...turnFlags, playerActed: true } };
    const enemyResult = enemyTurn(battleWithFlags, playerPokemon, enemyPokemon, log);
    playerPokemon = enemyResult.playerPokemon;
    enemyPokemon = enemyResult.enemyPokemon;
    log = enemyResult.log;

    const battleWithEnemyFlags: BattleState = { ...battleWithFlags, turnFlags: enemyResult.turnFlags };

    if (playerPokemon.currentHp <= 0) {
      return handlePlayerFaint(
        { ...state, inventory },
        { ...battleWithEnemyFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } },
        playerPokemon,
        log,
        inventory,
      );
    }

    return resolveEndOfTurn({ ...state, inventory }, battleWithEnemyFlags, playerPokemon, enemyPokemon, log, inventory);
  }

  if (item.kind === 'revive') {
    log = appendLog(log, `Você usou ${item.name}!`);
    if (playerPokemon.currentHp > 0) {
      log = appendLog(log, 'Mas não fez efeito.');
      inventory = state.inventory;
      return { ...state, battle: { ...battle, log } };
    }

    const restored = Math.floor(playerPokemon.maxHp / 2);
    playerPokemon = { ...playerPokemon, currentHp: restored, status: 'none', statusTurns: undefined };
    log = appendLog(log, `${playerPokemon.speciesName} foi revivido!`);

    const battleWithFlags: BattleState = { ...battle, turnFlags: { ...turnFlags, playerActed: true } };
    const enemyResult = enemyTurn(battleWithFlags, playerPokemon, enemyPokemon, log);
    playerPokemon = enemyResult.playerPokemon;
    enemyPokemon = enemyResult.enemyPokemon;
    log = enemyResult.log;

    const battleWithEnemyFlags: BattleState = { ...battleWithFlags, turnFlags: enemyResult.turnFlags };

    if (playerPokemon.currentHp <= 0) {
      return handlePlayerFaint(
        { ...state, inventory },
        { ...battleWithEnemyFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } },
        playerPokemon,
        log,
        inventory,
      );
    }

    return resolveEndOfTurn({ ...state, inventory }, battleWithEnemyFlags, playerPokemon, enemyPokemon, log, inventory);
  }

  if (item.kind === 'capture') {
    if (battle.kind === 'trainer') {
      log = appendLog(log, 'Não é possível capturar o Pokémon de um treinador!');
      return {
        ...state,
        battle: { ...battle, log },
      };
    }

    log = appendLog(log, `Você arremessou ${item.name}!`);
    const turnsPassed = Math.max(0, (battle.turnCount ?? 1) - 1);
    const capture = attemptCapture(enemyPokemon, item, {
      turnsPassed,
      dexOwned: Boolean(state.pokedex.caught[enemyPokemon.speciesId]),
    });

    for (let i = 1; i <= capture.shakes; i += 1) {
      log = appendLog(log, `Shake ${i}...`);
    }

    if (capture.success) {
      log = appendLog(log, `Capturou! ${enemyPokemon.speciesName} foi pego!`);
    } else {
      const breakoutMessages = [
        'Oh não! O Pokémon escapou!',
        'Quase! Parecia que ia capturar!',
        'Aargh! Quase tivemos!',
        'Foi por pouco! Ainda não foi desta vez.',
      ];
      const shakeIndex = Math.min(capture.shakes ?? 0, breakoutMessages.length - 1);
      const failMessage = breakoutMessages[shakeIndex] ?? breakoutMessages[0] ?? 'Oh não! O Pokémon escapou!';
      log = appendLog(log, failMessage);
    }

    const updatedBattle: BattleState = {
      ...battle,
      player: { ...battle.player, pokemon: playerPokemon },
      enemy: { ...battle.enemy, pokemon: enemyPokemon },
      log,
      phase: capture.success ? 'FINISHED' : 'CHOOSING_ACTION',
    };

    if (capture.success) {
      return concludeCapture({ ...state, battle: updatedBattle, inventory }, updatedBattle);
    }

    const battleWithFlags: BattleState = { ...battle, turnFlags: { ...turnFlags, playerActed: true } };
    const enemyResult = enemyTurn(battleWithFlags, playerPokemon, enemyPokemon, log);
    playerPokemon = enemyResult.playerPokemon;
    enemyPokemon = enemyResult.enemyPokemon;
    log = enemyResult.log;

    const battleWithEnemyFlags: BattleState = { ...battleWithFlags, turnFlags: enemyResult.turnFlags };

    if (playerPokemon.currentHp <= 0) {
      return handlePlayerFaint(
        { ...state, inventory },
        { ...battleWithEnemyFlags, enemy: { ...battle.enemy, pokemon: enemyPokemon } },
        playerPokemon,
        log,
        inventory,
      );
    }

    return resolveEndOfTurn({ ...state, inventory }, battleWithEnemyFlags, playerPokemon, enemyPokemon, log, inventory);
  }

  return state;
};

export const playerOpenSwitchMenu = (state: GameState): GameState => {
  if (state.mode !== 'battle' || !state.battle) {
    return state;
  }

  if (state.battle.phase === 'FINISHED') {
    return state;
  }

  if (state.battle.player.pokemon.volatiles?.trapped) {
    const log = appendLog(state.battle.log, 'Não pode trocar enquanto estiver preso!');
    return { ...state, battle: { ...state.battle, log } };
  }

  return {
    ...state,
    battle: { ...state.battle, phase: 'CHOOSING_SWITCH' },
  };
};

export const playerCancelSwitch = (state: GameState): GameState => {
  if (state.mode !== 'battle' || !state.battle) {
    return state;
  }

  if (state.battle.phase !== 'CHOOSING_SWITCH') {
    return state;
  }

  return {
    ...state,
    battle: { ...state.battle, phase: 'CHOOSING_ACTION' },
  };
};

export const playerChooseSwitch = (state: GameState, targetIndex: number): GameState => {
  if (state.mode !== 'battle' || !state.battle) {
    return state;
  }

  const battle = state.battle;
  const syncedParty = updatePartyMemberFromBattle(state.party, battle.playerActiveIndex, battle.player.pokemon);
  const target = syncedParty[targetIndex];

  if (!target || target.currentHp <= 0 || targetIndex === battle.playerActiveIndex) {
    return { ...state, party: syncedParty, battle };
  }

  if (battle.phase !== 'FORCED_SWITCH' && battle.player.pokemon.volatiles?.trapped) {
    const log = appendLog(battle.log, 'Não pode trocar enquanto estiver preso!');
    return { ...state, party: syncedParty, battle: { ...battle, log, phase: 'CHOOSING_ACTION' } };
  }

  const newBattlePokemon = createBattlePokemonFromParty(target);
  if (!newBattlePokemon) {
    return { ...state, party: syncedParty, battle };
  }

  let log = appendLog(battle.log, `Volte, ${battle.player.pokemon.speciesName}!`);
  log = appendLog(log, `Vai, ${newBattlePokemon.speciesName}!`);

  const baseBattle: BattleState = {
    ...battle,
    playerActiveIndex: targetIndex,
    player: { ...battle.player, pokemon: newBattlePokemon, partyIndex: targetIndex },
    playerMoves: buildMoveOptions(newBattlePokemon.moves),
    log,
  };

  const battleWithAbility = applySwitchInAbility(baseBattle, 'player');
  log = battleWithAbility.log;

  if (battle.phase === 'FORCED_SWITCH') {
    const updatedParty = updatePartyMemberFromBattle(syncedParty, targetIndex, newBattlePokemon);
    return {
      ...state,
      party: updatedParty,
      battle: { ...battleWithAbility, phase: 'CHOOSING_ACTION' },
    };
  }

  let playerPokemon = cloneBattlePokemon(battleWithAbility.player.pokemon);
  let enemyPokemon = cloneBattlePokemon(battleWithAbility.enemy.pokemon);
  const turnFlags: BattleState['turnFlags'] = {
    playerActed: battleWithAbility.turnFlags?.playerActed ?? false,
    enemyActed: battleWithAbility.turnFlags?.enemyActed ?? false,
  };

  if (battle.freeSwitchBeforeEnemySend && battle.pendingEnemySendIndex !== undefined) {
    const updatedParty = updatePartyMemberFromBattle(syncedParty, targetIndex, playerPokemon);
    const { battle: withEnemy } = sendTrainerPokemon(
      { ...battleWithAbility, enemyTeam: battle.enemyTeam, pendingEnemySendIndex: battle.pendingEnemySendIndex },
      battle.pendingEnemySendIndex,
      battleWithAbility.log,
    );
    return { ...state, party: updatedParty, battle: { ...withEnemy, freeSwitchBeforeEnemySend: false } };
  }

  const battleWithFlags: BattleState = { ...battleWithAbility, turnFlags: { ...turnFlags, playerActed: true } };
  const enemyResult = enemyTurn(battleWithFlags, playerPokemon, enemyPokemon, log);
  playerPokemon = enemyResult.playerPokemon;
  enemyPokemon = enemyResult.enemyPokemon;
  log = enemyResult.log;

  const battleWithEnemyFlags: BattleState = { ...battleWithFlags, turnFlags: enemyResult.turnFlags };

  if (playerPokemon.currentHp <= 0) {
    const battleAfterEnemy: BattleState = {
      ...battleWithEnemyFlags,
      player: { ...battleWithAbility.player, pokemon: playerPokemon },
      enemy: { ...battleWithAbility.enemy, pokemon: enemyPokemon },
    };
    return handlePlayerFaint({ ...state, party: syncedParty }, battleAfterEnemy, playerPokemon, log);
  }

  const updatedParty = updatePartyMemberFromBattle(syncedParty, targetIndex, playerPokemon);

  return resolveEndOfTurn({ ...state, party: updatedParty }, battleWithEnemyFlags, playerPokemon, enemyPokemon, log);
};
