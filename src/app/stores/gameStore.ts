import { defineStore } from 'pinia';
import {
  createInitialGameState,
  createEmptyMachineTeach,
  type GameState,
  type PlayerCharacter,
  type PlayerGender,
} from '../../game/engine/gameState';
import { applyChoice, getSceneById } from '../../game/systems/story/storyRunner';
import { palletTownScenes, palletTownStartingSceneId } from '../../content/scenes/palletTown_intro';
import type { StoryScene } from '../../game/types/story';
import { tryStartEncounter } from '../../game/encounters/rollEncounter';
import type { EncounterMethod } from '../../game/encounters/types';
import { encounterZones } from '../../data/firered/encounters/zones';
import { HMS, type HMId } from '../../game/progress/hms';
import { canUseHM as canUseHMEngine, useHM as useHMEngine } from '../../game/progress/useHM';
import { BADGES, type BadgeId } from '../../game/progress/badges';
import { KEY_ITEMS, emptyKeyItems, ensureKeyItems, type KeyItemId } from '../../game/progress/keyItems';
import { getMachine, getMove } from '../../data/firered/dexDB';
import {
  startWildBattle,
  playerChooseMove,
  playerUseStruggle,
  playerTryRun,
  playerUseItem,
  playerOpenSwitchMenu,
  playerChooseSwitch,
  playerCancelSwitch,
  trainerPromptChooseNoSwitch,
  trainerPromptChooseSwitch,
} from '../../game/systems/battle/battleEngine';
import { evolvePartyPokemon, tryEvolveByLevel } from '../../game/systems/progression/evolution';
import type { AbilitySlot, MoveId, PartyPokemon, PokemonGender, SpeciesId } from '../../game/types/pokemon';
import type { MachineId } from '../../game/types/machines';
import type { ItemId } from '../../game/types/items';
import { healParty as healPartyService } from '../../game/systems/services/heal';
import { depositToBox, withdrawFromBox } from '../../game/systems/services/pc';
import { buyItem } from '../../game/systems/services/mart';
import { useItemOnParty as useItemOnPartyEngine } from '../../game/systems/items/useItemOutOfBattle';
import { deleteSlot, listSlots, loadFromSlot, saveToSlot, type SaveSlot } from '../../game/persistence/saveSystem';
import { loadOptions, saveOptions, type OptionsState, type TextSpeed } from '../../game/persistence/options';
import { calcStatsGen3, resolveGenetics } from '../../game/core/statsGen3';
import { getSpecies } from '../../data/firered/dexDB';
import { pickAbilityForSpecies } from '../../game/core/abilities';
import { createMoveSlot, ensureMoveSlots } from '../../game/core/moveSlots';
import {
  enqueueLevelUpMoves,
  processMoveLearnQueue,
  replaceMoveInQueue,
  skipCurrentMove,
  resetMoveLearnQueue,
} from '../../game/systems/progression/moveLearnQueue';
import {
  cancelMachineTeach,
  confirmMachineTeach,
  teachMachineToPokemon,
} from '../../game/systems/items/teachMachine';

interface StartGamePayload {
  name: string;
  gender: PlayerGender;
}

interface WildBattlePayload {
  enemySpeciesId: SpeciesId;
  enemyLevel: number;
  returnSceneId: string;
}

const emptyBadges = BADGES.reduce<Record<BadgeId, boolean>>((acc, badge) => {
  acc[badge.id] = false;
  return acc;
}, {} as Record<BadgeId, boolean>);

const allBadges = BADGES.reduce<Record<BadgeId, boolean>>((acc, badge) => {
  acc[badge.id] = true;
  return acc;
}, {} as Record<BadgeId, boolean>);

const hydratePokemon = (pokemon: PartyPokemon): PartyPokemon => {
  const ensureGender = (gender?: PokemonGender): PokemonGender => gender ?? (Math.random() < 0.5 ? 'm' : 'f');
  const genetics = resolveGenetics(pokemon);
  const species = getSpecies(pokemon.speciesId);
  const preferredSlot: AbilitySlot | undefined = (pokemon.abilitySlot as AbilitySlot | undefined) ?? 1;
  const ability = pickAbilityForSpecies(pokemon.speciesId, Math.random, preferredSlot);
  const abilityId = pokemon.abilityId ?? ability.abilityId;
  const abilitySlot: AbilitySlot = (pokemon.abilitySlot as AbilitySlot | undefined) ?? ability.abilitySlot;

  const moves = ensureMoveSlots(pokemon.moves).slice(-4);

  if (!species) {
    const fallbackMaxHp = pokemon.maxHp || 1;
    const currentHp = Math.max(1, Math.min(fallbackMaxHp, pokemon.currentHp ?? fallbackMaxHp));
    return {
      ...pokemon,
      ...genetics,
      moves,
      maxHp: fallbackMaxHp,
      currentHp,
      abilityId,
      abilitySlot,
      gender: ensureGender(pokemon.gender),
    };
  }

  const stats = calcStatsGen3(species.baseStats, pokemon.level, genetics.ivs, genetics.evs, genetics.natureId);
  const currentHp = Math.max(1, Math.min(stats.hp, pokemon.currentHp ?? stats.hp));

  return {
    ...pokemon,
    ...genetics,
    moves,
    maxHp: stats.hp,
    currentHp,
    abilityId,
    abilitySlot,
    gender: ensureGender(pokemon.gender),
  };
};

const hydrateRoster = (party: PartyPokemon[]): PartyPokemon[] => party.map(hydratePokemon);

const recalcPokemonAtLevel = (pokemon: PartyPokemon, level: number): PartyPokemon => {
  const nextLevel = Math.max(1, level);
  const species = getSpecies(pokemon.speciesId);
  if (!species) {
    return { ...pokemon, level: nextLevel, xp: 0 };
  }

  const genetics = resolveGenetics(pokemon);
  const stats = calcStatsGen3(species.baseStats, nextLevel, genetics.ivs, genetics.evs, genetics.natureId);
  return {
    ...pokemon,
    level: nextLevel,
    xp: 0,
    maxHp: stats.hp,
    currentHp: stats.hp,
  };
};

export const useGameStore = defineStore('game', {
  state: () => ({
    currentSceneId: null as string | null,
    gameState: null as GameState | null,
    lastUiMessage: '' as string,
    saveSlots: listSlots(),
    options: loadOptions() as OptionsState,
  }),
  getters: {
    currentScene(state): StoryScene {
      const baseScene = getSceneById(palletTownScenes, state.currentSceneId);
      const defeated = state.gameState?.defeatedTrainers ?? {};

      let scene: StoryScene = baseScene;

      if (scene.id === 'hub:route1') {
        const youngsterDefeated = defeated['route1_youngster_1'];
        if (youngsterDefeated) {
          scene = {
            ...scene,
            choices: scene.choices.map((choice) =>
              choice.id === 'fight-youngster'
                ? { ...choice, label: 'Youngster já derrotado', disabled: true }
                : choice,
            ),
          };
        }
      }

      return scene;
    },
    isActive(state): boolean {
      return Boolean(state.gameState && state.currentSceneId);
    },
    party(state) {
      return state.gameState?.party ?? [];
    },
    mode(state): GameState['mode'] {
      return (state.gameState?.mode ?? 'story') as GameState['mode'];
    },
    battle(state) {
      return state.gameState?.battle ?? null;
    },
    inventory(state) {
      return (
        state.gameState?.inventory ?? {
          potion: 0,
          'poke-ball': 0,
          'great-ball': 0,
          'ultra-ball': 0,
          'master-ball': 0,
          'net-ball': 0,
          'repeat-ball': 0,
          'nest-ball': 0,
          'timer-ball': 0,
          antidote: 0,
          awakening: 0,
          'burn-heal': 0,
          'ice-heal': 0,
          'paralyze-heal': 0,
          revive: 0,
          'fire-stone': 0,
          'water-stone': 0,
          'thunder-stone': 0,
          'leaf-stone': 0,
          'moon-stone': 0,
        }
      );
    },
    machines(state) {
      return state.gameState?.machines ?? {};
    },
    box(state) {
      return state.gameState?.box ?? [];
    },
    money(state) {
      return state.gameState?.money ?? 0;
    },
    pokedex(state): GameState['pokedex'] {
      return state.gameState?.pokedex ?? { seen: {}, caught: {} };
    },
    quests(state) {
      return state.gameState?.quests ?? { active: {}, completed: {} };
    },
    uiMessage(state): string | null {
      return state.gameState?.uiMessage ?? null;
    },
    isInBattle(state): boolean {
      return state.gameState?.mode === 'battle';
    },
    isInOverworld(): boolean {
      return !this.isInBattle;
    },
  },
  actions: {
    maybeAutoSave(reason: string) {
      if (!this.options.autoSave) {
        return;
      }

      if (!this.gameState) {
        return;
      }

      if (this.gameState.mode !== 'story') {
        return;
      }

      const data = {
        version: 1 as const,
        savedAt: new Date().toISOString(),
        gameState: this.gameState,
        currentSceneId: this.currentSceneId ?? this.gameState.currentSceneId,
      };

      saveToSlot(1, data);
      this.refreshSaveSlots();

      const message = 'Auto-saved.';
      this.gameState = {
        ...this.gameState,
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    startNewGame(payload: StartGamePayload) {
      const normalizedName = payload.name.trim() || 'Treinador';
      const player: PlayerCharacter = {
        id: `player-${Date.now()}`,
        name: normalizedName,
        starterSpeciesId: null,
        gender: payload.gender,
      };

      this.gameState = createInitialGameState(player);
      this.currentSceneId = palletTownStartingSceneId;
      this.gameState.currentSceneId = this.currentSceneId;
    },
    setTextSpeed(value: TextSpeed) {
      this.options = { ...this.options, textSpeed: value };
      saveOptions(this.options);
    },

    setAutoSave(value: boolean) {
      this.options = { ...this.options, autoSave: value };
      saveOptions(this.options);
    },

    setConfirmActions(value: boolean) {
      this.options = { ...this.options, confirmActions: value };
      saveOptions(this.options);
    },
    refreshSaveSlots() {
      this.saveSlots = listSlots();
    },
    choose(index: number) {
      if (!this.gameState) {
        return;
      }

      const prevLocation = this.gameState.locationId;
      const choice = this.currentScene.choices[index];
      if (!choice) {
        return;
      }

      this.gameState = applyChoice(this.gameState, choice);
      this.currentSceneId = this.gameState?.currentSceneId ?? choice.nextSceneId ?? this.currentSceneId;
      if (this.gameState) {
        this.gameState.currentSceneId = this.currentSceneId;
        this.lastUiMessage = this.gameState.uiMessage ?? '';

        if (this.gameState.mode === 'story' && this.gameState.locationId !== prevLocation) {
          this.maybeAutoSave('location-change');
        }
      }
    },
    startWildBattle(payload: WildBattlePayload) {
      if (!this.gameState) {
        return;
      }

      this.gameState = startWildBattle(
        this.gameState,
        payload.enemySpeciesId,
        payload.enemyLevel,
        payload.returnSceneId,
      );
    },

    openMainMenu() {
      if (!this.gameState || this.gameState.mode === 'battle') {
        return;
      }

      const returnSceneId = this.currentSceneId ?? this.gameState.currentSceneId;
      if (!returnSceneId) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'menu',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },

    closeMainMenu() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },

    openOptions() {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'options',
      };
    },

    closeOptions() {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'menu',
      };
    },

    menuGoTo(
      target:
        | 'party'
        | 'bag'
        | 'machines'
        | 'pokedex'
        | 'journal'
        | 'save'
        | 'options'
        | 'encounterLab'
        | 'hms'
        | 'badges'
        | 'keyItems'
        | 'progressLab'
        | 'close',
    ) {
      if (!this.gameState) {
        return;
      }

      if (target === 'close') {
        this.closeMainMenu();
        return;
      }

      const returnSceneId = this.currentSceneId ?? this.gameState.currentSceneId;
      if (!returnSceneId) {
        return;
      }

      if (target === 'party') {
        this.openParty(returnSceneId);
        return;
      }

      if (target === 'bag') {
        this.openBag(returnSceneId);
        return;
      }

      if (target === 'machines') {
        this.openMachines(returnSceneId);
        return;
      }

      if (target === 'pokedex') {
        this.openPokedexFromMenu();
        return;
      }

      if (target === 'journal') {
        this.openJournal(returnSceneId);
        return;
      }
      if (target === 'save') {
        this.openSaveLoad();
        return;
      }

      if (target === 'options') {
        this.openOptions();
        return;
      }

      if (target === 'hms') {
        this.openHMMenu(returnSceneId);
        return;
      }

      if (target === 'badges') {
        this.openBadges(returnSceneId);
        return;
      }

      if (target === 'keyItems') {
        this.openKeyItems(returnSceneId);
        return;
      }

      if (target === 'progressLab') {
        this.openProgressLab(returnSceneId);
        return;
      }

      if (target === 'encounterLab') {
        this.openEncounterLab(returnSceneId);
        return;
      }

      const message = 'Opções ainda não disponíveis.';
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },
    battleChooseMove(moveId: MoveId) {
      if (!this.gameState) {
        return;
      }

      const prevMode = this.gameState.mode;
      this.gameState = playerChooseMove(this.gameState, moveId);

      if (this.gameState.mode === 'story') {
        this.currentSceneId = this.gameState.currentSceneId;
      }

      if (prevMode === 'battle' && this.gameState.mode === 'story') {
        this.maybeAutoSave('battle-end');
      }
    },
    battleUseStruggle() {
      if (!this.gameState) {
        return;
      }

      const prevMode = this.gameState.mode;
      this.gameState = playerUseStruggle(this.gameState);

      if (this.gameState.mode === 'story') {
        this.currentSceneId = this.gameState.currentSceneId;
      }

      if (prevMode === 'battle' && this.gameState.mode === 'story') {
        this.maybeAutoSave('battle-end');
      }
    },
    battleUseItem(itemId: ItemId) {
      if (!this.gameState) {
        return;
      }

      const prevMode = this.gameState.mode;
      this.gameState = playerUseItem(this.gameState, itemId);

      if (this.gameState.mode === 'story') {
        this.currentSceneId = this.gameState.currentSceneId;
      }

      if (prevMode === 'battle' && this.gameState.mode === 'story') {
        this.maybeAutoSave('battle-end');
      }
    },

    battleTryRun() {
      if (!this.gameState) {
        return;
      }

      const prevMode = this.gameState.mode;
      this.gameState = playerTryRun(this.gameState);

      if (this.gameState.mode === 'story') {
        this.currentSceneId = this.gameState.currentSceneId;
      }

      if (prevMode === 'battle' && this.gameState.mode === 'story') {
        this.maybeAutoSave('battle-end');
      }
    },

    battleOpenSwitchMenu() {
      if (!this.gameState) {
        return;
      }

      this.gameState = playerOpenSwitchMenu(this.gameState);
    },

    battleCancelSwitch() {
      if (!this.gameState) {
        return;
      }

      this.gameState = playerCancelSwitch(this.gameState);
    },

    trainerPromptNoSwitch() {
      if (!this.gameState) {
        return;
      }

      const prevMode = this.gameState.mode;
      this.gameState = trainerPromptChooseNoSwitch(this.gameState);

      if (prevMode === 'battle' && this.gameState.mode === 'story') {
        this.maybeAutoSave('battle-end');
      }
    },

    trainerPromptSwitch() {
      if (!this.gameState) {
        return;
      }

      const prevMode = this.gameState.mode;
      this.gameState = trainerPromptChooseSwitch(this.gameState);

      if (prevMode === 'battle' && this.gameState.mode === 'story') {
        this.maybeAutoSave('battle-end');
      }
    },

    confirmEvolution() {
      if (!this.gameState?.pendingEvolution) {
        return;
      }

      this.gameState = evolvePartyPokemon(
        this.gameState,
        this.gameState.pendingEvolution.partyIndex,
        this.gameState.pendingEvolution.to,
      );
      this.currentSceneId = this.gameState.currentSceneId;
    },

    cancelEvolution() {
      if (!this.gameState?.pendingEvolution) {
        return;
      }

      const message = 'A evolução foi cancelada.';
      const returnMode = this.gameState.pendingEvolution.returnMode;
      this.gameState = {
        ...this.gameState,
        mode: returnMode,
        pendingEvolution: null,
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.currentSceneId = this.gameState.currentSceneId;
    },

    battleChooseSwitch(partyIndex: number) {
      if (!this.gameState) {
        return;
      }

      const prevMode = this.gameState.mode;
      this.gameState = playerChooseSwitch(this.gameState, partyIndex);

      if (prevMode === 'battle' && this.gameState.mode === 'story') {
        this.maybeAutoSave('battle-end');
      }
    },
    openPC(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'pc',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },
    openPokedexFromMenu() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.currentSceneId ?? this.gameState.currentSceneId;
      if (!returnSceneId) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'pokedex',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },
    openMart(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'mart',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },
    openJournalFromMenu() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.currentSceneId ?? this.gameState.currentSceneId;
      if (!returnSceneId) {
        return;
      }

      this.openJournal(returnSceneId);
    },
    openJournal(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'journal',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },

    openBag(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'bag',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },

    openMachines(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'machines',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },

    openSaveLoad() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.currentSceneId ?? this.gameState.currentSceneId;
      if (!returnSceneId) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'saveLoad',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
      this.refreshSaveSlots();
    },

    openHMMenu(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'hmMenu',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },

    openEncounterLab(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'encounterLab',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
        encounterLab: this.gameState.encounterLab ?? { selectedZoneId: 'test_zone' },
      };
      this.currentSceneId = returnSceneId;
    },

    openBadges(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'badges',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
        playerProgress: {
          badges: { ...(this.gameState.playerProgress?.badges ?? emptyBadges) },
          keyItems: ensureKeyItems(this.gameState.playerProgress?.keyItems),
        },
      };
      this.currentSceneId = returnSceneId;
    },

    openProgressLab(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'progressLab',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
        playerProgress: {
          badges: { ...(this.gameState.playerProgress?.badges ?? emptyBadges) },
          keyItems: ensureKeyItems(this.gameState.playerProgress?.keyItems),
        },
      };
      this.currentSceneId = returnSceneId;
    },

    closeEncounterLab() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
        uiReturnSceneId: null,
      };
      this.currentSceneId = returnSceneId;
    },

    openKeyItems(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'keyItems',
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
        playerProgress: {
          badges: { ...(this.gameState.playerProgress?.badges ?? emptyBadges) },
          keyItems: ensureKeyItems(this.gameState.playerProgress?.keyItems),
        },
      };
      this.currentSceneId = returnSceneId;
    },

    closeBadges() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
        uiReturnSceneId: null,
      };
      this.currentSceneId = returnSceneId;
    },

    closeProgressLab() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
        uiReturnSceneId: null,
      };
      this.currentSceneId = returnSceneId;
    },

    closeKeyItems() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
        uiReturnSceneId: null,
      };
      this.currentSceneId = returnSceneId;
    },

    closeHMMenu() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
        uiReturnSceneId: null,
      };
      this.currentSceneId = returnSceneId;
    },

    closeSaveLoad() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },

    saveGame(slot: SaveSlot) {
      if (!this.gameState) {
        return;
      }

      if (this.gameState.mode === 'battle') {
        this.gameState = {
          ...this.gameState,
          uiMessage: 'Não é possível salvar durante a batalha.',
          uiMessageLog: [...(this.gameState.uiMessageLog ?? []), 'Não é possível salvar durante a batalha.'],
        };
        return;
      }

      const data = {
        version: 1 as const,
        savedAt: new Date().toISOString(),
        gameState: this.gameState,
        currentSceneId: this.currentSceneId,
      };

      saveToSlot(slot, data);
      this.refreshSaveSlots();

      const message = `Salvo no Slot ${slot}.`;
      this.gameState = {
        ...this.gameState,
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    loadGame(slot: SaveSlot) {
      const loaded = loadFromSlot(slot);
      if (!loaded) {
        if (this.gameState) {
          const message = `Slot ${slot} vazio.`;
          this.gameState = {
            ...this.gameState,
            uiMessage: message,
            uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
          };
          this.lastUiMessage = message;
        }
        return;
      }

      const restored: GameState = {
        ...loaded.gameState,
        mode: 'story',
        battle: null,
        currentSceneId: loaded.currentSceneId,
        selectedPartyIndex: loaded.gameState.selectedPartyIndex ?? null,
        selectedMoveIndex: loaded.gameState.selectedMoveIndex ?? null,
        isMoveDetailsOpen: loaded.gameState.isMoveDetailsOpen ?? false,
        machines: loaded.gameState.machines ?? {},
        encounterLab: loaded.gameState.encounterLab ?? { selectedZoneId: 'test_zone' },
        playerProgress: {
          badges: { ...emptyBadges, ...(loaded.gameState.playerProgress?.badges ?? {}) },
          keyItems: ensureKeyItems(
            (loaded.gameState as unknown as { playerProgress?: { keyItems?: Record<KeyItemId, number> } }).playerProgress
              ?.keyItems ?? (loaded.gameState as unknown as { keyItems?: Record<KeyItemId, number> }).keyItems,
          ),
        },
      };

      restored.party = hydrateRoster(restored.party ?? []);
      restored.box = hydrateRoster(restored.box ?? []);

      restored.moveLearnQueue = {
        active: false,
        pokemonPartyIndex: null,
        pendingMoves: [],
        currentMoveId: null,
        stage: 'idle',
        returnMode: 'story',
      };

      restored.machineTeach = createEmptyMachineTeach('story');

      this.gameState = restored;
      this.currentSceneId = loaded.currentSceneId;
      this.lastUiMessage = `Carregado Slot ${slot}.`;
      this.gameState.uiMessage = this.lastUiMessage;
      this.gameState.uiMessageLog = [...(this.gameState.uiMessageLog ?? []), this.lastUiMessage];
      this.refreshSaveSlots();
    },

    deleteSave(slot: SaveSlot) {
      deleteSlot(slot);
      this.refreshSaveSlots();

      if (this.gameState) {
        const message = `Slot ${slot} apagado.`;
        this.gameState = {
          ...this.gameState,
          uiMessage: message,
          uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
        };
        this.lastUiMessage = message;
      }
    },
    closeService() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
        uiReturnSceneId: null,
      };
      this.currentSceneId = returnSceneId;
    },
    closeJournal() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
        uiReturnSceneId: null,
      };
      this.currentSceneId = returnSceneId;
    },
    healParty() {
      if (!this.gameState) {
        return;
      }

      this.gameState = healPartyService(this.gameState);
    },
    pcDeposit(partyIndex: number) {
      if (!this.gameState) {
        return;
      }

      this.gameState = depositToBox(this.gameState, partyIndex);
    },
    pcWithdraw(boxIndex: number) {
      if (!this.gameState) {
        return;
      }

      this.gameState = withdrawFromBox(this.gameState, boxIndex);
    },
    martBuy(itemId: ItemId, qty = 1) {
      if (!this.gameState) {
        return;
      }

      this.gameState = buyItem(this.gameState, itemId, qty);
    },

    addItem(itemId: ItemId, qty = 1) {
      if (!this.gameState) {
        return;
      }

      const current = this.gameState.inventory[itemId] ?? 0;
      const nextQty = Math.max(0, current + qty);
      const inventory = { ...this.gameState.inventory, [itemId]: nextQty };
      const message = `Recebeu ${qty}x ${itemId}.`;

      this.gameState = {
        ...this.gameState,
        inventory,
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    addMachine(machineId: MachineId, qty = 1) {
      if (!this.gameState) {
        return;
      }

      const machine = getMachine(machineId);
      const baseQty = this.gameState.machines?.[machineId] ?? 0;
      const nextQty = machine?.kind === 'hm' ? Math.max(baseQty, 1) : Math.max(0, baseQty + qty);
      const machines = { ...this.gameState.machines, [machineId]: nextQty };
      const label = machine?.name ?? machineId.toUpperCase();
      const prefix = machine?.kind === 'tm' ? `${qty}x ` : '';
      const message = `Recebeu ${prefix}${label}.`;

      this.gameState = {
        ...this.gameState,
        machines,
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    hasMachine(machineId: MachineId): boolean {
      if (!this.gameState) {
        return false;
      }

      const qty = this.gameState.machines?.[machineId] ?? 0;
      return qty > 0;
    },

    debugLevelUpFirstPokemon(delta = 1) {
      if (!this.gameState) {
        return;
      }

      const party = [...this.gameState.party];
      const first = party[0];
      if (!first) {
        const message = 'Nenhum Pokémon na party.';
        this.gameState = {
          ...this.gameState,
          uiMessage: message,
          uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
        };
        this.lastUiMessage = message;
        return;
      }

      const oldLevel = first.level;
      const targetLevel = Math.max(1, first.level + delta);
      const leveled = recalcPokemonAtLevel(first, targetLevel);
      party[0] = leveled;

      const levelMessage = `(DEBUG) ${leveled.speciesName} subiu para o nível ${leveled.level}.`;
      let nextState: GameState = {
        ...this.gameState,
        party,
        uiMessage: levelMessage,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), levelMessage],
      };

      nextState = enqueueLevelUpMoves(nextState, 0, oldLevel, targetLevel, 'story');
      const learnResult = processMoveLearnQueue(nextState);
      nextState = learnResult.state;

      if (!learnResult.waitingForChoice) {
        const evoResult = tryEvolveByLevel(nextState, 0);
        nextState = evoResult.state;
        if (!evoResult.evolved) {
          nextState = { ...nextState, uiMessage: levelMessage };
        }
      }

      this.gameState = nextState;
      this.lastUiMessage = nextState.uiMessage ?? '';
    },

    debugSetFirstPokemonLevel(level: number) {
      if (!this.gameState) {
        return;
      }

      const party = [...this.gameState.party];
      const first = party[0];
      if (!first) {
        const message = 'Nenhum Pokémon na party.';
        this.gameState = {
          ...this.gameState,
          uiMessage: message,
          uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
        };
        this.lastUiMessage = message;
        return;
      }

      const oldLevel = first.level;
      const targetLevel = Math.max(1, Math.floor(level));
      const leveled = recalcPokemonAtLevel(first, targetLevel);
      party[0] = leveled;

      const levelMessage = `(DEBUG) ${leveled.speciesName} definido para o nível ${leveled.level}.`;
      let nextState: GameState = {
        ...this.gameState,
        party,
        uiMessage: levelMessage,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), levelMessage],
      };

      nextState = enqueueLevelUpMoves(nextState, 0, oldLevel, targetLevel, 'story');
      const learnResult = processMoveLearnQueue(nextState);
      nextState = learnResult.state;

      if (!learnResult.waitingForChoice) {
        const evoResult = tryEvolveByLevel(nextState, 0);
        nextState = evoResult.state;
        if (!evoResult.evolved) {
          nextState = { ...nextState, uiMessage: levelMessage };
        }
      }

      this.gameState = nextState;
      this.lastUiMessage = nextState.uiMessage ?? '';
    },

    removeItem(itemId: ItemId, qty = 1) {
      if (!this.gameState) {
        return;
      }

      const current = this.gameState.inventory[itemId] ?? 0;
      const nextQty = Math.max(0, current - qty);
      const inventory = { ...this.gameState.inventory, [itemId]: nextQty };
      const message = `Removeu ${qty}x ${itemId}.`;

      this.gameState = {
        ...this.gameState,
        inventory,
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    hasItem(itemId: ItemId, qty = 1) {
      if (!this.gameState) {
        return false;
      }
      return (this.gameState.inventory[itemId] ?? 0) >= qty;
    },

    confirmLearnMove(replaceIndex: number | null) {
      if (!this.gameState) {
        return;
      }

      const result = replaceIndex === null
        ? skipCurrentMove(this.gameState)
        : replaceMoveInQueue(this.gameState, replaceIndex);

      this.gameState = result.state;
      this.currentSceneId = this.gameState.currentSceneId;
      this.lastUiMessage = this.gameState.uiMessage ?? this.lastUiMessage;
    },

    confirmTeachMachine(slotIndex: number) {
      if (!this.gameState) {
        return;
      }

      const result = confirmMachineTeach(this.gameState, slotIndex);
      this.gameState = result.state;
      this.currentSceneId = this.gameState.currentSceneId;
      this.lastUiMessage = result.messages[result.messages.length - 1] ?? this.lastUiMessage;
    },

    cancelTeachMachine() {
      if (!this.gameState) {
        return;
      }

      const result = cancelMachineTeach(this.gameState);
      this.gameState = result.state;
      this.currentSceneId = this.gameState.currentSceneId;
      this.lastUiMessage = result.messages[result.messages.length - 1] ?? this.lastUiMessage;
    },

    openParty(returnSceneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'party',
        selectedPartyIndex: null,
        selectedMoveIndex: null,
        isMoveDetailsOpen: false,
        uiReturnSceneId: returnSceneId,
        currentSceneId: returnSceneId,
      };
      this.currentSceneId = returnSceneId;
    },

    openPokemonSummary(index: number) {
      if (!this.gameState) {
        return;
      }

      if (index < 0 || index >= this.gameState.party.length) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        selectedPartyIndex: index,
        mode: 'pokemonSummary',
        selectedMoveIndex: null,
        isMoveDetailsOpen: false,
      };
    },

    closePokemonSummary() {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'party',
        selectedPartyIndex: null,
        selectedMoveIndex: null,
        isMoveDetailsOpen: false,
      };
    },

    openPokemonMoves() {
      if (!this.gameState) {
        return;
      }

      if (this.gameState.selectedPartyIndex === null) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'pokemonMoves',
        selectedMoveIndex: null,
        isMoveDetailsOpen: false,
      };
    },

    closePokemonMoves() {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        mode: 'pokemonSummary',
        selectedMoveIndex: null,
        isMoveDetailsOpen: false,
      };
    },

    openMoveDetails(moveIndex: number) {
      if (!this.gameState) {
        return;
      }

      const idx = this.gameState.selectedPartyIndex;
      const member = idx !== null ? this.gameState.party[idx] : null;
      if (!member) {
        return;
      }

      if (moveIndex < 0 || moveIndex >= (member.moves?.length ?? 0)) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        selectedMoveIndex: moveIndex,
        isMoveDetailsOpen: true,
      };
    },

    closeMoveDetails() {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        isMoveDetailsOpen: false,
      };
    },

    reorderParty(from: number, to: number) {
      if (!this.gameState) {
        return;
      }

      const party = [...this.gameState.party];
      if (
        from < 0 ||
        to < 0 ||
        from >= party.length ||
        to >= party.length ||
        from === to
      ) {
        return;
      }

      const fromMon = party[from];
      const toMon = party[to];
      if (!fromMon || !toMon) {
        return;
      }

      [party[from], party[to]] = [toMon, fromMon];

      this.gameState = { ...this.gameState, party };
    },

    openPartyFromMenu() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.currentSceneId ?? this.gameState.currentSceneId;
      if (!returnSceneId) {
        return;
      }

      this.openParty(returnSceneId);
    },

    closeParty() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
        uiReturnSceneId: null,
        selectedPartyIndex: null,
      };
      this.currentSceneId = returnSceneId;
    },

    closeBag() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
        uiReturnSceneId: null,
        selectedPartyIndex: null,
      };
      this.currentSceneId = returnSceneId;
    },

    closeMachines() {
      if (!this.gameState) {
        return;
      }

      const returnSceneId = this.gameState.uiReturnSceneId ?? this.currentSceneId;
      this.gameState = {
        ...this.gameState,
        mode: 'story',
        currentSceneId: returnSceneId,
        uiReturnSceneId: null,
      };
      this.currentSceneId = returnSceneId;
    },

    useItemOnParty(itemId: ItemId, partyIndex: number) {
      if (!this.gameState) {
        return;
      }

      const result = useItemOnPartyEngine(this.gameState, itemId, partyIndex);
      this.gameState = result.state;
      this.lastUiMessage = result.messages[result.messages.length - 1] ?? '';
    },

    teachMachine(machineId: MachineId, partyIndex: number) {
      if (!this.gameState) {
        return;
      }

      const result = teachMachineToPokemon(this.gameState, machineId, partyIndex, this.gameState.mode);
      this.gameState = result.state;
      this.currentSceneId = this.gameState.currentSceneId;
      this.lastUiMessage = result.messages[result.messages.length - 1] ?? this.lastUiMessage;
    },

    canUseHM(hmId: HMId) {
      if (!this.gameState) {
        return { ok: false, reason: 'Jogo não iniciado.' } as const;
      }

      return canUseHMEngine(this.gameState, hmId);
    },

    useHM(hmId: HMId) {
      if (!this.gameState) {
        return;
      }

      const result = useHMEngine(this.gameState, hmId);
      this.gameState = result.state;
      this.lastUiMessage = result.message;
    },

    teachHMToFirstPokemon(hmId: HMId) {
      if (!this.gameState) {
        return;
      }

      const hm = HMS[hmId];
      if (!hm) {
        return;
      }

      const party = [...this.gameState.party];
      if (!party.length) {
        const message = 'Nenhum Pokémon na party.';
        this.gameState = {
          ...this.gameState,
          uiMessage: message,
          uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
        };
        this.lastUiMessage = message;
        return;
      }

      const firstMember = party[0];
      if (!firstMember) {
        return;
      }

      const normalizedMoves = ensureMoveSlots(firstMember.moves ?? []);
      const alreadyHas = normalizedMoves.some((slot) => slot.id === hm.moveId);
      if (!alreadyHas) {
        const newSlot = createMoveSlot(hm.moveId as MoveId);
        const trimmed = normalizedMoves.slice(-3); // keep at most 3 existing moves
        const nextMoves = [...trimmed, newSlot];
        party[0] = { ...firstMember, moves: nextMoves };
      }

      const moveName = getMove(hm.moveId as MoveId)?.name ?? hm.moveId;
      const message = alreadyHas
        ? `${firstMember.speciesName} já conhece ${moveName}.`
        : `(DEBUG) ${firstMember.speciesName} aprendeu ${moveName}!`;

      this.gameState = {
        ...this.gameState,
        party,
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    hasBadge(badgeId: BadgeId): boolean {
      if (!this.gameState) {
        return false;
      }

      return Boolean(this.gameState.playerProgress?.badges?.[badgeId]);
    },

    giveBadge(badgeId: BadgeId) {
      if (!this.gameState) {
        return;
      }

      const message = `Badge ${badgeId} obtida.`;
      this.gameState = {
        ...this.gameState,
        playerProgress: {
          badges: { ...(this.gameState.playerProgress?.badges ?? emptyBadges), [badgeId]: true },
          keyItems: ensureKeyItems(this.gameState.playerProgress?.keyItems),
        },
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    giveAllBadges() {
      if (!this.gameState) {
        return;
      }

      const message = 'Todas as badges obtidas.';
      this.gameState = {
        ...this.gameState,
        playerProgress: {
          badges: { ...allBadges },
          keyItems: ensureKeyItems(this.gameState.playerProgress?.keyItems),
        },
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    removeBadge(badgeId: BadgeId) {
      if (!this.gameState) {
        return;
      }

      const message = `Badge ${badgeId} removida.`;
      this.gameState = {
        ...this.gameState,
        playerProgress: {
          badges: { ...(this.gameState.playerProgress?.badges ?? emptyBadges), [badgeId]: false },
          keyItems: ensureKeyItems(this.gameState.playerProgress?.keyItems),
        },
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    removeAllBadges() {
      if (!this.gameState) {
        return;
      }

      const message = 'Todas as badges removidas.';
      this.gameState = {
        ...this.gameState,
        playerProgress: {
          badges: { ...emptyBadges },
          keyItems: ensureKeyItems(this.gameState.playerProgress?.keyItems),
        },
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    hasKeyItem(keyItemId: KeyItemId): boolean {
      if (!this.gameState) {
        return false;
      }

      return Boolean(this.gameState.playerProgress?.keyItems?.[keyItemId]);
    },

    giveKeyItem(keyItemId: KeyItemId) {
      if (!this.gameState) {
        return;
      }

      const name = KEY_ITEMS.find((item) => item.id === keyItemId)?.name ?? keyItemId;
      const message = `${name} obtido.`;
      this.gameState = {
        ...this.gameState,
        playerProgress: {
          badges: { ...(this.gameState.playerProgress?.badges ?? emptyBadges) },
          keyItems: { ...ensureKeyItems(this.gameState.playerProgress?.keyItems), [keyItemId]: 1 },
        },
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    removeKeyItem(keyItemId: KeyItemId) {
      if (!this.gameState) {
        return;
      }

      const name = KEY_ITEMS.find((item) => item.id === keyItemId)?.name ?? keyItemId;
      const message = `${name} removido.`;
      this.gameState = {
        ...this.gameState,
        playerProgress: {
          badges: { ...(this.gameState.playerProgress?.badges ?? emptyBadges) },
          keyItems: { ...ensureKeyItems(this.gameState.playerProgress?.keyItems), [keyItemId]: 0 },
        },
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    resetProgress() {
      if (!this.gameState) {
        return;
      }

      const message = 'Progresso resetado.';
      this.gameState = {
        ...this.gameState,
        machines: {},
        playerProgress: {
          badges: { ...emptyBadges },
          keyItems: { ...emptyKeyItems },
        },
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    giveAllRods() {
      if (!this.gameState) {
        return;
      }

      const base = ensureKeyItems(this.gameState.playerProgress?.keyItems);
      const nextKeyItems = {
        ...base,
        'old-rod': 1,
        'good-rod': 1,
        'super-rod': 1,
      } as Record<KeyItemId, number>;
      const message = 'Todas as varas concedidas.';
      this.gameState = {
        ...this.gameState,
        playerProgress: {
          badges: { ...(this.gameState.playerProgress?.badges ?? emptyBadges) },
          keyItems: nextKeyItems,
        },
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    removeAllRods() {
      if (!this.gameState) {
        return;
      }

      const base = ensureKeyItems(this.gameState.playerProgress?.keyItems);
      const nextKeyItems = {
        ...base,
        'old-rod': 0,
        'good-rod': 0,
        'super-rod': 0,
      } as Record<KeyItemId, number>;
      const message = 'Todas as varas removidas.';
      this.gameState = {
        ...this.gameState,
        playerProgress: {
          badges: { ...(this.gameState.playerProgress?.badges ?? emptyBadges) },
          keyItems: nextKeyItems,
        },
        uiMessage: message,
        uiMessageLog: [...(this.gameState.uiMessageLog ?? []), message],
      };
      this.lastUiMessage = message;
    },

    setEncounterZone(zoneId: string) {
      if (!this.gameState) {
        return;
      }

      this.gameState = {
        ...this.gameState,
        encounterLab: {
          selectedZoneId: zoneId,
        },
      };
    },

    startEncounter(method: EncounterMethod) {
      if (!this.gameState) {
        return;
      }

      const selectedZoneId = this.gameState.encounterLab?.selectedZoneId ?? 'test_zone';
      const result = tryStartEncounter(this.gameState, selectedZoneId, method);
      this.gameState = result.state;
      this.currentSceneId = this.gameState.currentSceneId;

      if (!result.started && this.gameState.mode === 'encounterLab') {
        this.lastUiMessage = this.gameState.uiMessage ?? '';
      }

      if (result.started && this.gameState.mode === 'story') {
        this.maybeAutoSave('battle-end');
      }
    },
  },
});
