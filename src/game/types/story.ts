import type { SpeciesId } from './pokemon';
import type { LocationId } from '../engine/gameState';
import type { ItemId } from './items';

export type StoryEffect =
  | {
      type: 'set-flag';
      flag: string;
      value: boolean;
    }
  | {
      type: 'setFlag';
      key: string;
      value: boolean;
    }
  | {
      type: 'giveStarter';
      speciesId: SpeciesId;
    }
  | {
      type: 'startWildBattle';
      enemySpeciesId: SpeciesId;
      enemyLevel: number;
      returnSceneId: string;
    }
  | {
      type: 'goToLocation';
      locationId: LocationId;
      nextSceneId: string;
    }
  | {
      type: 'rollWildEncounter';
      locationId: LocationId;
      enemyReturnSceneId: string;
      noEncounterNextSceneId: string;
    }
  | {
      type: 'startTrainerBattle';
      trainerId: string;
      returnSceneIdWin: string;
    }
  | {
      type: 'openPokedex';
      returnSceneId: string;
    }
  | {
      type: 'healParty';
    }
  | {
      type: 'openPC';
      returnSceneId: string;
    }
  | {
      type: 'openMart';
      returnSceneId: string;
    }
  | {
      type: 'closeService';
      returnSceneId: string;
    }
  | {
      type: 'openParty';
      returnSceneId: string;
    }
  | {
      type: 'startQuest';
      questId: string;
    }
  | {
      type: 'completeQuest';
      questId: string;
    }
  | {
      type: 'openJournal';
      returnSceneId: string;
    }
  | {
      type: 'setKeyItem';
      key: string;
      value: boolean;
    }
  | {
      type: 'giveItem';
      itemId: ItemId;
      qty: number;
      onceFlag?: string;
    };

export interface StoryChoice {
  id: string;
  label: string;
  nextSceneId: string | null;
  effects?: StoryEffect[];
  disabled?: boolean;
  requiresFlag?: string;
  requiresQuestCompleted?: string;
  blockedText?: string;
}

export interface StoryScene {
  id: string;
  paragraphs: string[];
  choices: StoryChoice[];
}

export type StorySceneMap = Record<string, StoryScene>;
