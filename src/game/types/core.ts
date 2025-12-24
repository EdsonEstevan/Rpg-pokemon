import type { SpeciesId } from './pokemon';

export interface PlayerProfile {
  id: string;
  name: string;
  starterSpeciesId: SpeciesId | null;
}

export interface GameContext {
  player: PlayerProfile;
  startedAt: number;
}
