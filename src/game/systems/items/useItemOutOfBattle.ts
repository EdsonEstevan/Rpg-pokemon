import type { GameState } from '../../engine/gameState';
import type { PartyPokemon } from '../../types/pokemon';
import type { ItemId, ItemDef, Inventory } from '../../types/items';
import { fireRedItemsById } from '@/data/firered/items/items';
import { getItemEvolutionTarget } from '@/data/firered/dexDB';
import { applyEvolution } from '../progression/evolution';
import { isEvoStone } from '../../items/items';

const consumeItem = (inventory: Inventory, itemId: ItemId): Inventory => {
  const current = inventory[itemId] ?? 0;
  if (current <= 0) {
    return inventory;
  }
  return { ...inventory, [itemId]: current - 1 };
};

const healHp = (pokemon: PartyPokemon, item: ItemDef): { updated: PartyPokemon; applied: boolean; amount: number } => {
  const amount = item.healAmount ?? 0;
  if (amount <= 0 || pokemon.currentHp <= 0) {
    return { updated: pokemon, applied: false, amount: 0 };
  }
  const missing = Math.max(pokemon.maxHp - pokemon.currentHp, 0);
  if (missing <= 0) {
    return { updated: pokemon, applied: false, amount: 0 };
  }
  const heal = Math.min(missing, amount);
  return {
    updated: { ...pokemon, currentHp: pokemon.currentHp + heal },
    applied: true,
    amount: heal,
  };
};

const healStatus = (
  pokemon: PartyPokemon,
  item: ItemDef,
): { updated: PartyPokemon; applied: boolean } => {
  const targetStatus = item.statusType;
  if (!targetStatus) {
    return { updated: pokemon, applied: false };
  }
  if (pokemon.status !== targetStatus) {
    return { updated: pokemon, applied: false };
  }
  return {
    updated: { ...pokemon, status: 'none', statusTurns: undefined },
    applied: true,
  };
};

const revive = (
  pokemon: PartyPokemon,
): { updated: PartyPokemon; applied: boolean; amount: number } => {
  if (pokemon.currentHp > 0) {
    return { updated: pokemon, applied: false, amount: 0 };
  }
  const restored = Math.floor(pokemon.maxHp / 2);
  return {
    updated: { ...pokemon, currentHp: restored, status: 'none', statusTurns: undefined },
    applied: restored > 0,
    amount: restored,
  };
};

export const useItemOnParty = (
  state: GameState,
  itemId: ItemId,
  partyIndex: number,
): { state: GameState; messages: string[]; ok: boolean } => {
  const item = fireRedItemsById[itemId];
  const qty = state.inventory[itemId] ?? 0;
  const partyMember = state.party[partyIndex];

  if (!item || !partyMember) {
    return { state, messages: ['Nada aconteceu.'], ok: false };
  }

  if (qty <= 0) {
    const message = `Você não tem mais ${item.name}.`;
    return {
      state: {
        ...state,
        uiMessage: message,
        uiMessageLog: [...(state.uiMessageLog ?? []), message],
      },
      messages: [message],
      ok: false,
    };
  }

  let updatedMember = partyMember;
  let applied = false;
  let message = `${item.name} não teve efeito.`;
  let nextState: GameState = state;
  let logMessages: string[] = [];

  if (item.kind === 'heal_hp') {
    const result = healHp(partyMember, item);
    updatedMember = result.updated;
    applied = result.applied;
    if (applied) {
      message = `${item.name} curou ${result.amount} HP de ${partyMember.speciesName}.`;
      logMessages = [message];
    }
  } else if (item.kind === 'heal_status') {
    const result = healStatus(partyMember, item);
    updatedMember = result.updated;
    applied = result.applied;
    if (applied) {
      message = `${partyMember.speciesName} se curou do status!`;
      logMessages = [message];
    }
  } else if (item.kind === 'revive') {
    const result = revive(partyMember);
    updatedMember = result.updated;
    applied = result.applied;
    if (applied) {
      message = `${partyMember.speciesName} foi revivido! HP restaurado em ${result.amount}.`;
      logMessages = [message];
    }
  } else if (item.kind === 'evo-stone' || isEvoStone(item.id)) {
    const target = getItemEvolutionTarget(partyMember.speciesId, item.id);
    if (!target) {
      message = 'Não teve efeito!';
    } else {
      const evoResult = applyEvolution(state, partyIndex, target);
      nextState = evoResult.state;
      applied = evoResult.applied;
      message = evoResult.messages[evoResult.messages.length - 1] ?? message;
      logMessages = evoResult.messages;
    }
  }

  if (!applied) {
    const uiMessageLog = [...(state.uiMessageLog ?? []), message];
    return {
      state: {
        ...state,
        uiMessage: message,
        uiMessageLog,
      },
      messages: [message],
      ok: false,
    };
  }

  const updatedParty: PartyPokemon[] =
    item.kind === 'evo-stone' || isEvoStone(item.id)
      ? nextState.party
      : nextState.party.map((mon, idx) => (idx === partyIndex ? updatedMember : mon));
  const updatedInventory = consumeItem(nextState.inventory, itemId);
  const shouldAppendLog = !(item.kind === 'evo-stone' || isEvoStone(item.id));
  const uiMessageLog = shouldAppendLog
    ? [...(nextState.uiMessageLog ?? []), ...logMessages]
    : nextState.uiMessageLog ?? [];
  const uiMessage = shouldAppendLog
    ? logMessages[logMessages.length - 1] ?? message
    : nextState.uiMessage ?? message;

  return {
    state: {
      ...nextState,
      party: updatedParty,
      inventory: updatedInventory,
      uiMessageLog,
      uiMessage,
    },
    messages: logMessages.length ? logMessages : [message],
    ok: true,
  };
};
