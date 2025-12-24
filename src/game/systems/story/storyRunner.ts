import type { StoryChoice, StoryScene, StorySceneMap } from '../../types/story';
import type { GameState } from '../../engine/gameState';
import type { ItemId } from '../../types/items';
import type { PartyPokemon, SpeciesId } from '../../types/pokemon';
import { getMove, getMovesUpToLevel, getSpecies } from '@/data/firered/dexDB';
import { startWildBattle, startTrainerBattle } from '../battle/battleEngine';
import { calcStatsGen3, rollIvs, rollNatureId, zeroEvs } from '../../core/statsGen3';
import { pickAbilityForSpecies } from '../../core/abilities';
import { healParty as healPartyService } from '../services/heal';
import { rollWildEncounter } from '../world/encounters';
import { questDefsById } from '../../data/quests';
import { ensureMoveSlots } from '../../core/moveSlots';
import { ensureKeyItems, type KeyItemId } from '../../progress/keyItems';

const missingScene = (sceneId?: string): StoryScene => ({
  id: sceneId ?? 'scene:not-found',
  paragraphs: ['Cena não encontrada.'],
  choices: [],
});

const STARTER_LEVEL = 5;

const buildStarterPokemon = (speciesId: SpeciesId): PartyPokemon | null => {
  const species = getSpecies(speciesId);
  if (!species) {
    return null;
  }

  const knownMoves = getMovesUpToLevel(speciesId, STARTER_LEVEL)
    .map((entry) => entry.moveId)
    .filter((moveId) => getMove(moveId));
  const starterMoves = ensureMoveSlots((knownMoves.length ? knownMoves : ['tackle']).slice(-4));
  const genetics = { ivs: rollIvs(), evs: zeroEvs, natureId: rollNatureId() };
  const ability = pickAbilityForSpecies(speciesId, Math.random, 1);
  const stats = calcStatsGen3(species.baseStats, STARTER_LEVEL, genetics.ivs, genetics.evs, genetics.natureId);
  const maxHp = stats.hp;

  return {
    id: `starter-${speciesId}-${Date.now()}`,
    speciesId,
    speciesName: species.name,
    level: STARTER_LEVEL,
    currentHp: maxHp,
    maxHp,
    moves: starterMoves,
    xp: 0,
    status: 'none',
    statusTurns: 0,
    abilityId: ability.abilityId,
    abilitySlot: ability.abilitySlot,
    ivs: genetics.ivs,
    evs: genetics.evs,
    natureId: genetics.natureId,
  };
};

export function getSceneById(scenes: StorySceneMap, sceneId: string | null): StoryScene {
  if (!sceneId) {
    return missingScene();
  }

  return scenes[sceneId] ?? missingScene(sceneId);
}

export function applyChoice(state: GameState, choice: StoryChoice): GameState {
  const blockedText = choice.blockedText ?? 'Você não pode seguir por aqui ainda.';

  if (choice.requiresFlag && state.flags[choice.requiresFlag] !== true) {
    return { ...state, uiMessage: blockedText };
  }

  if (choice.requiresQuestCompleted && !state.quests.completed[choice.requiresQuestCompleted]) {
    return { ...state, uiMessage: blockedText };
  }

  let nextFlags = { ...state.flags };
  let nextParty = [...state.party];
  let nextPlayer = state.player;
  let nextStarterId = state.lastStarterSpeciesId;
  let nextMode = state.mode;
  let nextUiReturn = state.uiReturnSceneId ?? null;
  let nextSceneId = choice.nextSceneId ?? state.currentSceneId;
  let nextLocation = state.locationId;
  let nextUiMessage: string | null = null;
  let pendingWildBattle:
    | { enemySpeciesId: SpeciesId; enemyLevel: number; returnSceneId: string }
    | null = null;
  let pendingHeal = false;
  let pendingCloseReturn: string | null = null;
  let pendingTrainerBattle: { trainerId: string; returnSceneIdWin: string } | null = null;
  let updatedQuests: GameState['quests'] | null = null;
  let updatedKeyItems: GameState['playerProgress']['keyItems'] | null = null;
  let updatedInventory: GameState['inventory'] | null = null;

  if (choice.effects?.length) {
    for (const effect of choice.effects) {
      if (effect.type === 'set-flag') {
        nextFlags[effect.flag] = effect.value;
      }

      if (effect.type === 'setFlag') {
        nextFlags = { ...nextFlags, [effect.key]: effect.value };
      }

      if (effect.type === 'giveStarter') {
        const alreadyInParty = nextParty.some((member) => member.speciesId === effect.speciesId);
        if (!alreadyInParty) {
          const starter = buildStarterPokemon(effect.speciesId);
          if (starter) {
            nextParty = [...nextParty, starter];
          }
        }

        nextStarterId = effect.speciesId;
        nextPlayer = {
          ...nextPlayer,
          starterSpeciesId: effect.speciesId,
        };
      }

      if (effect.type === 'startWildBattle') {
        pendingWildBattle = {
          enemySpeciesId: effect.enemySpeciesId,
          enemyLevel: effect.enemyLevel,
          returnSceneId: effect.returnSceneId,
        };
      }

      if (effect.type === 'goToLocation') {
        nextLocation = effect.locationId;
        nextSceneId = effect.nextSceneId;
      }

      if (effect.type === 'rollWildEncounter') {
        nextLocation = effect.locationId;
        const encounter = rollWildEncounter(effect.locationId);
        if (encounter) {
          pendingWildBattle = {
            enemySpeciesId: encounter.enemySpeciesId,
            enemyLevel: encounter.enemyLevel,
            returnSceneId: effect.enemyReturnSceneId,
          };
        } else {
          nextSceneId = effect.noEncounterNextSceneId;
        }
      }

      if (effect.type === 'startTrainerBattle') {
        if (!state.defeatedTrainers[effect.trainerId]) {
          pendingTrainerBattle = {
            trainerId: effect.trainerId,
            returnSceneIdWin: effect.returnSceneIdWin,
          };
        } else {
          nextSceneId = effect.returnSceneIdWin;
        }
      }

      if (effect.type === 'openPokedex') {
        nextMode = 'pokedex';
        nextUiReturn = effect.returnSceneId;
        nextSceneId = effect.returnSceneId;
      }

      if (effect.type === 'openParty') {
        nextMode = 'party';
        nextUiReturn = effect.returnSceneId;
        nextSceneId = effect.returnSceneId;
      }

      if (effect.type === 'openJournal') {
        nextMode = 'journal';
        nextUiReturn = effect.returnSceneId;
        nextSceneId = effect.returnSceneId;
      }

      if (effect.type === 'healParty') {
        pendingHeal = true;
      }

      if (effect.type === 'openPC') {
        nextMode = 'pc';
        nextUiReturn = effect.returnSceneId;
      }

      if (effect.type === 'openMart') {
        nextMode = 'mart';
        nextUiReturn = effect.returnSceneId;
      }

      if (effect.type === 'setKeyItem') {
        const keyItemId = effect.key as KeyItemId;
        const current: GameState['playerProgress']['keyItems'] =
          updatedKeyItems ?? ensureKeyItems(state.playerProgress?.keyItems);
        updatedKeyItems = { ...current, [keyItemId]: effect.value ? 1 : 0 };
      }

      if (effect.type === 'giveItem') {
        const alreadyPicked = effect.onceFlag ? nextFlags[effect.onceFlag] === true : false;
        if (alreadyPicked) {
          nextUiMessage = 'Já pegou aqui.';
        } else {
          const currentInventory: GameState['inventory'] = updatedInventory ?? state.inventory;
          const itemId: ItemId = effect.itemId;
          const qty = effect.qty ?? 1;
          const nextAmount = (currentInventory[itemId] ?? 0) + qty;
          updatedInventory = { ...currentInventory, [itemId]: nextAmount };

          if (effect.onceFlag) {
            nextFlags = { ...nextFlags, [effect.onceFlag]: true };
          }

          nextUiMessage = `Você pegou ${itemId === 'potion' ? 'Potion' : itemId}!`;
        }
      }

      if (effect.type === 'closeService') {
        nextMode = 'story';
        pendingCloseReturn = effect.returnSceneId;
      }

      if (effect.type === 'startQuest') {
        const quest = questDefsById[effect.questId];
        const baseQuests: GameState['quests'] = updatedQuests ?? state.quests;
        if (quest && !baseQuests.completed[quest.id] && !baseQuests.active[quest.id]) {
          const nextActive = { ...baseQuests.active, [quest.id]: { id: quest.id, startedAt: Date.now() } };
          const nextCompleted = { ...baseQuests.completed };
          updatedQuests = { active: nextActive, completed: nextCompleted };
        }
      }

      if (effect.type === 'completeQuest') {
        const quest = questDefsById[effect.questId];
        const baseQuests: GameState['quests'] = updatedQuests ?? state.quests;
        if (quest) {
          const nextActive = { ...baseQuests.active };
          delete nextActive[quest.id];
          const nextCompleted = { ...baseQuests.completed, [quest.id]: true };
          updatedQuests = { active: nextActive, completed: nextCompleted };
        }
      }
    }
  }

  const updatedState: GameState = {
    ...state,
    flags: nextFlags,
    party: nextParty,
    player: nextPlayer,
    lastStarterSpeciesId: nextStarterId,
    mode: nextMode,
    uiReturnSceneId: nextUiReturn,
    currentSceneId: nextSceneId,
    locationId: nextLocation,
    quests: updatedQuests ?? state.quests,
    playerProgress: {
      ...state.playerProgress,
      keyItems: updatedKeyItems ?? ensureKeyItems(state.playerProgress?.keyItems),
    },
    inventory: updatedInventory ?? state.inventory,
    uiMessage: nextUiMessage,
  };

  const healedState = pendingHeal ? healPartyService(updatedState) : updatedState;

  if (pendingCloseReturn) {
    return {
      ...healedState,
      mode: 'story',
      currentSceneId: pendingCloseReturn,
      uiReturnSceneId: null,
    };
  }

  if (pendingWildBattle) {
    return startWildBattle(
      healedState,
      pendingWildBattle.enemySpeciesId,
      pendingWildBattle.enemyLevel,
      pendingWildBattle.returnSceneId,
    );
  }

  if (pendingTrainerBattle) {
    return startTrainerBattle(healedState, pendingTrainerBattle.trainerId, pendingTrainerBattle.returnSceneIdWin);
  }

  return healedState;
}
