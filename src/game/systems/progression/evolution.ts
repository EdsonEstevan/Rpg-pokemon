import { getLevelEvolution as dbGetLevelEvolution, getSpecies } from '@/data/firered/dexDB';
import type { GameState } from '../../engine/gameState';
import type { AbilitySlot, SpeciesId } from '../../types/pokemon';
import { calcStatsGen3, resolveGenetics } from '../../core/statsGen3';
import { pickAbilityForSpecies } from '../../core/abilities';

export const getLevelEvolution = (speciesId: SpeciesId, level: number): SpeciesId | null => {
  return dbGetLevelEvolution(speciesId, level);
};

export const evolvePartyPokemon = (
  state: GameState,
  partyIndex: number,
  toSpeciesId: SpeciesId,
): GameState => {
  const party = [...state.party];
  const member = party[partyIndex];
  const species = getSpecies(toSpeciesId);
  const forward = member ? dbGetLevelEvolution(member.speciesId, member.level) : null;
  if (!member || !species || forward !== toSpeciesId) {
    return state;
  }

  const oldMax = member.maxHp || 1;
  const ratio = member.currentHp / oldMax;
  const genetics = resolveGenetics(member);
  const preferredSlot: AbilitySlot | undefined = (member.abilitySlot as AbilitySlot | undefined) ?? 1;
  const ability = pickAbilityForSpecies(toSpeciesId, Math.random, preferredSlot);
  const newStats = calcStatsGen3(species.baseStats, member.level, genetics.ivs, genetics.evs, genetics.natureId);
  const newMaxHp = newStats.hp;
  const newCurrentHp = Math.max(1, Math.min(newMaxHp, Math.round(newMaxHp * ratio)));

  const evolvedMember = {
    ...member,
    speciesId: toSpeciesId,
    speciesName: species.name,
    maxHp: newMaxHp,
    currentHp: newCurrentHp,
    abilityId: ability.abilityId,
    abilitySlot: ability.abilitySlot,
  };

  party[partyIndex] = evolvedMember;

  let battle = state.battle;
  if (battle && battle.playerActiveIndex === partyIndex) {
    const battleStats = calcStatsGen3(species.baseStats, evolvedMember.level, genetics.ivs, genetics.evs, genetics.natureId);
    const battlePokemon = {
      ...battle.player.pokemon,
      speciesId: toSpeciesId,
      speciesName: species.name,
      types: species.types,
      stats: battleStats,
      maxHp: battleStats.hp,
      currentHp: Math.max(1, Math.min(battleStats.hp, Math.round(battleStats.hp * ratio))),
      abilityId: ability.abilityId,
      abilitySlot: ability.abilitySlot,
      ivs: genetics.ivs,
      evs: genetics.evs,
      natureId: genetics.natureId,
    };

    battle = {
      ...battle,
      player: { ...battle.player, pokemon: battlePokemon },
      playerMoves: battle.playerMoves, // moves stay the same
    };
  }

  const message = `Parabéns! ${member.speciesName} evoluiu para ${species.name}!`;

  return {
    ...state,
    party,
    battle,
    pendingEvolution: null,
    mode: state.pendingEvolution?.returnMode ?? 'story',
    uiMessage: message,
    uiMessageLog: [...(state.uiMessageLog ?? []), message],
  };
};

export const applyEvolution = (
  state: GameState,
  partyIndex: number,
  toSpeciesId: SpeciesId,
): { state: GameState; applied: boolean; messages: string[] } => {
  const party = [...state.party];
  const member = party[partyIndex];
  const species = getSpecies(toSpeciesId);

  if (!member || !species) {
    return { state, applied: false, messages: [] };
  }

  const oldMaxHp = Math.max(member.maxHp || 1, 1);
  const genetics = resolveGenetics(member);
  const preferredSlot: AbilitySlot | undefined = (member.abilitySlot as AbilitySlot | undefined) ?? 1;
  const ability = pickAbilityForSpecies(toSpeciesId, Math.random, preferredSlot);
  const stats = calcStatsGen3(species.baseStats, member.level, genetics.ivs, genetics.evs, genetics.natureId);
  const newMaxHp = stats.hp;
  const hpDelta = newMaxHp - oldMaxHp;
  const newCurrentHp = Math.max(1, Math.min(newMaxHp, member.currentHp + hpDelta));

  const evolvedMember = {
    ...member,
    speciesId: toSpeciesId,
    speciesName: species.name,
    maxHp: newMaxHp,
    currentHp: newCurrentHp,
    abilityId: ability.abilityId,
    abilitySlot: ability.abilitySlot,
  };

  party[partyIndex] = evolvedMember;

  let battle = state.battle;
  if (battle && battle.playerActiveIndex === partyIndex) {
    const battleStats = calcStatsGen3(species.baseStats, evolvedMember.level, genetics.ivs, genetics.evs, genetics.natureId);
    const battleHp = Math.max(1, Math.min(battleStats.hp, (battle.player.pokemon?.currentHp ?? newCurrentHp) + hpDelta));

    battle = {
      ...battle,
      player: {
        ...battle.player,
        pokemon: {
          ...battle.player.pokemon,
          speciesId: toSpeciesId,
          speciesName: species.name,
          types: species.types,
          stats: battleStats,
          maxHp: battleStats.hp,
          currentHp: battleHp,
          abilityId: ability.abilityId,
          abilitySlot: ability.abilitySlot,
          ivs: genetics.ivs,
          evs: genetics.evs,
          natureId: genetics.natureId,
        },
      },
    };
  }

  const messageStart = `${member.speciesName} está evoluindo!`;
  const messageEnd = `${member.speciesName} evoluiu para ${species.name}!`;
  const messages = [messageStart, messageEnd];

  const pokedex = {
    ...state.pokedex,
    seen: { ...(state.pokedex?.seen ?? {}), [toSpeciesId]: true },
    caught: { ...(state.pokedex?.caught ?? {}), [toSpeciesId]: true },
  };

  return {
    state: {
      ...state,
      party,
      battle,
      pokedex,
      uiMessage: messageEnd,
      uiMessageLog: [...(state.uiMessageLog ?? []), ...messages],
    },
    applied: true,
    messages,
  };
};

export const tryEvolveByLevel = (
  state: GameState,
  partyIndex: number,
): { state: GameState; evolved: boolean; messages: string[] } => {
  const member = state.party[partyIndex];
  if (!member) {
    return { state, evolved: false, messages: [] };
  }

  const target = dbGetLevelEvolution(member.speciesId, member.level);
  if (!target) {
    return { state, evolved: false, messages: [] };
  }

  const result = applyEvolution(state, partyIndex, target);
  return { state: result.state, evolved: result.applied, messages: result.messages };
};
