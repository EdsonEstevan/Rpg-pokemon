import type { GameState } from '../../engine/gameState';
import type { PartyPokemon } from '../../types/pokemon';
import { restoreMoveSlots } from '../../core/moveSlots';

export const healParty = (state: GameState): GameState => {
  const healedParty: PartyPokemon[] = state.party.map((member) => ({
    ...member,
    currentHp: member.maxHp,
    status: 'none' as const,
    moves: restoreMoveSlots(member.moves),
  }));

  return {
    ...state,
    party: healedParty,
  };
};
