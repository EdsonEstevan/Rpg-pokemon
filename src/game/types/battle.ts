import type {
  AbilitySlot,
  MoveData,
  MoveId,
  MoveSlot,
  NatureId,
  PokemonGender,
  SpeciesId,
  StatSpread,
  Stats,
  StatusName,
  TypeName,
} from './pokemon';

export type BattlePhase =
  | 'CHOOSING_ACTION'
  | 'CHOOSING_MOVE'
  | 'CHOOSING_SWITCH'
  | 'FORCED_SWITCH'
  | 'TRAINER_SEND_PROMPT'
  | 'RESOLVING'
  | 'FINISHED';

export interface BattleVolatiles {
  confusedTurns?: number;
  flinched?: boolean;
  infatuatedBy?: 'player' | 'enemy';
  trapped?: { turns: number; source: 'player' | 'enemy'; moveId: string };
}

export interface BattlePokemon {
  speciesId: SpeciesId;
  speciesName: string;
  level: number;
  currentHp: number;
  maxHp: number;
  types: TypeName[];
  stats: Stats;
  ivs: StatSpread;
  evs: StatSpread;
  natureId: NatureId;
  abilityId: string;
  abilitySlot: AbilitySlot;
  flashFireActive?: boolean;
  moves: MoveSlot[];
  status: StatusName;
  statusTurns?: number;
  seededBy?: 'player' | 'enemy';
  volatiles?: BattleVolatiles;
  gender?: PokemonGender;
  stages: {
    atk: number;
    def: number;
    spAtk: number;
    spDef: number;
    speed: number;
    accuracy: number;
    evasion: number;
  };
}

export interface BattleMoveOption {
  slotIndex: number;
  id: MoveId;
  name: string;
  type: MoveData['type'];
  category: MoveData['category'];
  power: number;
  accuracy: number;
  currentPp: number;
  maxPp: number;
}

export interface BattleSide {
  pokemon: BattlePokemon;
  partyIndex?: number; // only defined for the player side
}

export interface BattleState {
  id: string;
  kind: 'wild' | 'trainer';
  phase: BattlePhase;
  turnCount: number;
  playerActiveIndex: number;
  player: BattleSide;
  enemy: BattleSide;
  enemyTeam: BattlePokemon[];
  enemyActiveIndex: number;
  pendingEnemySendIndex?: number;
  freeSwitchBeforeEnemySend?: boolean;
  playerMoves: BattleMoveOption[];
  log: string[];
  escapeAttempts?: number;
  returnSceneId: string;
  trainerId?: string;
  trainerName?: string;
  rewardMoney?: number;
  turnFlags?: { playerActed?: boolean; enemyActed?: boolean };
}
