import type { GameState } from '../../engine/gameState';

const MAX_PARTY = 6;

export const depositToBox = (state: GameState, partyIndex: number): GameState => {
  if (partyIndex < 0 || partyIndex >= state.party.length) {
    return state;
  }

  if (state.party.length <= 1) {
    return state;
  }

  const party = [...state.party];
  const [removed] = party.splice(partyIndex, 1);
  if (!removed) {
    return state;
  }

  return {
    ...state,
    party,
    box: [...state.box, removed],
  };
};

export const withdrawFromBox = (state: GameState, boxIndex: number): GameState => {
  if (boxIndex < 0 || boxIndex >= state.box.length) {
    return state;
  }

  if (state.party.length >= MAX_PARTY) {
    return state;
  }

  const box = [...state.box];
  const [pulled] = box.splice(boxIndex, 1);
  if (!pulled) {
    return state;
  }

  return {
    ...state,
    party: [...state.party, pulled],
    box,
  };
};
