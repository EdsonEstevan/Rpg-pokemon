import type { GameState, LocationId } from '../../engine/gameState';

export const goToLocation = (state: GameState, locationId: LocationId): GameState => {
  return {
    ...state,
    locationId,
  };
};
