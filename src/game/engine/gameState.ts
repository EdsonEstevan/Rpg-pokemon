import type { PlayerProfile } from '../types/core';
import type { PartyPokemon, SpeciesId, MoveId } from '../types/pokemon';
import type { MachineId, MachineKind } from '../types/machines';
import { BADGES, type BadgeId } from '../progress/badges';
import { emptyKeyItems, type KeyItemId } from '../progress/keyItems';
import type { BattleState } from '../types/battle';
import type { Inventory } from '../types/items';
import type { QuestState } from '../types/quest';
import type { MoveLearnQueueState } from '../systems/progression/moveLearnQueue';

export type PlayerGender = 'male' | 'female' | 'nonbinary';

export type PlayerCharacter = PlayerProfile & {
  gender: PlayerGender;
};

export type LocationId = 'pallet' | 'route1' | 'viridian' | 'viridian_forest';

export type GameMode =
  | 'story'
  | 'battle'
  | 'pc'
  | 'mart'
  | 'pokedex'
  | 'moveLearn'
  | 'party'
  | 'pokemonSummary'
  | 'pokemonMoves'
  | 'bag'
  | 'machines'
  | 'journal'
  | 'evolution'
  | 'menu'
  | 'options'
  | 'saveLoad'
  | 'encounterLab'
  | 'hmMenu'
  | 'badges'
  | 'keyItems'
  | 'progressLab';

export interface MachineTeachState {
  active: boolean;
  machineId: MachineId | null;
  moveId: MoveId | null;
  kind: MachineKind | null;
  partyIndex: number | null;
  returnMode: GameMode;
}

export const createEmptyMachineTeach = (returnMode: GameMode = 'story'): MachineTeachState => ({
  active: false,
  machineId: null,
  moveId: null,
  kind: null,
  partyIndex: null,
  returnMode,
});

export interface GameState {
  player: PlayerCharacter;
  flags: Record<string, boolean>;
  party: PartyPokemon[];
  box: PartyPokemon[];
  lastStarterSpeciesId: SpeciesId | null;
  battle: BattleState | null;
  mode: GameMode;
  selectedPartyIndex: number | null;
  selectedMoveIndex: number | null;
  isMoveDetailsOpen: boolean;
  currentSceneId: string | null;
  uiReturnSceneId?: string | null;
  uiMessageLog?: string[];
  uiMessage?: string | null;
  inventory: Inventory;
  machines: Record<MachineId, number>;
  money: number;
  locationId: LocationId;
  pokedex: {
    seen: Record<number, boolean>;
    caught: Record<number, boolean>;
  };
  defeatedTrainers: Record<string, boolean>;
  quests: {
    active: Record<string, QuestState>;
    completed: Record<string, boolean>;
  };
  playerProgress: {
    badges: Record<BadgeId, boolean>;
    keyItems: Record<KeyItemId, number>;
  };
  encounterLab: {
    selectedZoneId: string;
  };
  moveLearnQueue: MoveLearnQueueState;
  machineTeach: MachineTeachState;
  pendingEvolution: {
    partyIndex: number;
    from: SpeciesId;
    to: SpeciesId;
    returnMode: 'battle' | 'story';
  } | null;
}

export type GameStateSnapshot = GameState;

export function createInitialGameState(player: PlayerCharacter): GameState {
  const initialBadges = BADGES.reduce<Record<BadgeId, boolean>>((acc, badge) => {
    acc[badge.id] = false;
    return acc;
  }, {} as Record<BadgeId, boolean>);
  const initialKeyItems = { ...emptyKeyItems };

  return {
    player,
    flags: {
      oakQuestAvailable: true,
    },
    party: [],
    box: [],
    lastStarterSpeciesId: null,
    battle: null,
    mode: 'story',
    selectedPartyIndex: null,
    selectedMoveIndex: null,
    isMoveDetailsOpen: false,
    currentSceneId: null,
    inventory: {
      potion: 2,
      'poke-ball': 5,
      'great-ball': 0,
      'ultra-ball': 0,
      'master-ball': 0,
      'net-ball': 0,
      'repeat-ball': 0,
      'nest-ball': 0,
      'timer-ball': 0,
      antidote: 1,
      awakening: 1,
      'burn-heal': 1,
      'ice-heal': 1,
      'paralyze-heal': 1,
      revive: 1,
      'fire-stone': 0,
      'water-stone': 0,
      'thunder-stone': 0,
      'leaf-stone': 0,
      'moon-stone': 0,
    },
    machines: {},
    money: 3000,
    uiReturnSceneId: null,
    uiMessageLog: [],
    uiMessage: null,
    locationId: 'pallet',
    pokedex: {
      seen: {},
      caught: {},
    },
    playerProgress: {
      badges: initialBadges,
      keyItems: initialKeyItems,
    },
    defeatedTrainers: {},
    quests: {
      active: {},
      completed: {},
    },
    encounterLab: {
      selectedZoneId: 'test_zone',
    },
    moveLearnQueue: {
      active: false,
      pokemonPartyIndex: null,
      pendingMoves: [],
      currentMoveId: null,
      stage: 'idle',
      returnMode: 'story',
    },
    machineTeach: createEmptyMachineTeach('story'),
    pendingEvolution: null,
  };
}
