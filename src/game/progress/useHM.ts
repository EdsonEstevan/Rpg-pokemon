import type { GameState } from '../engine/gameState';
import type { MoveId } from '../types/pokemon';
import { BADGES } from './badges';
import { HMS, type HMId } from './hms';

export const findPartyPokemonWithMove = (party: GameState['party'], moveId: MoveId): number | null => {
  const index = party.findIndex((member) => member.moves.some((slot) => slot.id === moveId));
  return index >= 0 ? index : null;
};

export const canUseHM = (
  state: GameState,
  hmId: HMId,
):
  | { ok: true; pokemonIndex: number }
  | { ok: false; reason: 'missing_badge'; detail: string }
  | { ok: false; reason: 'missing_move' } => {
  const hm = HMS[hmId];
  if (!hm) {
    return { ok: false, reason: 'missing_move' };
  }

  if (hm.requiredBadgeId) {
    const hasBadge = Boolean(state.playerProgress?.badges?.[hm.requiredBadgeId]);
    if (!hasBadge) {
      return { ok: false, reason: 'missing_badge', detail: hm.requiredBadgeId };
    }
  }

  const partyIndex = findPartyPokemonWithMove(state.party, hm.moveId);
  if (partyIndex === null) {
    return { ok: false, reason: 'missing_move' };
  }

  return { ok: true, pokemonIndex: partyIndex };
};

export const useHM = (
  state: GameState,
  hmId: HMId,
): { state: GameState; ok: boolean; message: string } => {
  const check = canUseHM(state, hmId);
  if (!check.ok) {
    const hm = HMS[hmId];
    const badgeName = check.reason === 'missing_badge'
      ? BADGES.find((b) => b.id === check.detail)?.name ?? check.detail
      : null;
    const failMessage =
      check.reason === 'missing_badge'
        ? `Não pode usar ${hm.label}. Precisa da ${badgeName}.`
        : `Não pode usar ${hm.label}. Sem Pokémon com o golpe.`;
    const nextState: GameState = {
      ...state,
      uiMessage: failMessage,
      uiMessageLog: [...(state.uiMessageLog ?? []), failMessage],
    };
    return { state: nextState, ok: false, message: failMessage };
  }

  const hm = HMS[hmId];
  const pokemon = state.party[check.pokemonIndex];
  if (!pokemon) {
    const fallback = 'Sem Pokémon com o golpe.';
    const nextState: GameState = {
      ...state,
      uiMessage: fallback,
      uiMessageLog: [...(state.uiMessageLog ?? []), fallback],
    };
    return { state: nextState, ok: false, message: fallback };
  }

  const message = `${pokemon.speciesName} usou ${hm.label}!`;

  const nextState: GameState = {
    ...state,
    uiMessage: message,
    uiMessageLog: [...(state.uiMessageLog ?? []), message],
  };

  return { state: nextState, ok: true, message };
};
