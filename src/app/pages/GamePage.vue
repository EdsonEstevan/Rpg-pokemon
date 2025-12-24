<template>
  <main class="page page--game">
    <section v-if="!isGameRunning" class="panel panel--start">
      <h2>Nova Campanha</h2>
      <label class="field">
        <span>Nome</span>
        <input v-model="playerName" type="text" placeholder="Digite o nome" />
      </label>
      <label class="field">
        <span>Gênero</span>
        <select v-model="playerGender">
          <option value="male">Masculino</option>
          <option value="female">Feminino</option>
          <option value="nonbinary">Neutro</option>
        </select>
      </label>
      <button type="button" class="panel__cta" :disabled="!canStart" @click="handleStart">
        Começar jornada
      </button>
    </section>

    <template v-else>
      <GlobalMenuBar v-if="isInOverworld" @open-menu="handleOpenMenu" />

      <section v-if="modeValue === 'battle'" class="panel panel--battle">
        <BattlePanel
          v-if="battle"
          :battle="battle"
          :inventory="inventory"
          :party="party"
          @choose-move="handleBattleMove"
          @try-run="handleTryRun"
          @use-item="handleBattleItem"
          @use-struggle="handleUseStruggle"
          @open-switch-menu="handleOpenSwitch"
          @choose-switch="handleChooseSwitch"
          @cancel-switch="handleCancelSwitch"
          @trainer-prompt-no-switch="handleTrainerNoSwitch"
          @trainer-prompt-switch="handleTrainerSwitch"
        />
      </section>

      <section v-else-if="modeValue === 'pc'" class="panel panel--pc">
        <PCPanel
          :party="party"
          :box="box"
          @deposit="handleDeposit"
          @withdraw="handleWithdraw"
          @back="handleBackToCenter"
        />
      </section>

    <section v-else-if="modeValue === 'mart'" class="panel panel--mart">
      <MartPanel
        :money="money"
        :inventory="inventory"
        @buy="handleBuy"
        @back="handleBackToCenter"
      />
    </section>

    <section v-else-if="modeValue === 'moveLearn'" class="panel panel--move-learn">
      <MoveLearnPanel
        v-if="moveLearnPrompt"
        :pokemon-name="moveLearnPrompt.pokemonName"
        :current-moves="moveLearnPrompt.currentMoves"
        :new-move="moveLearnPrompt.newMove"
        :title="moveLearnPrompt.title"
        :label="moveLearnPrompt.label"
        :subtitle="moveLearnPrompt.subtitle"
        :cancel-label="moveLearnPrompt.cancelLabel"
        @replace="handleReplaceMovePrompt"
        @cancel="handleCancelMovePrompt"
      />
    </section>

    <section v-else-if="modeValue === 'evolution'" class="panel panel--move-learn">
      <EvolutionPanel
        v-if="pendingEvolution && pendingEvolutionNames"
        :from-name="pendingEvolutionNames.from"
        :to-name="pendingEvolutionNames.to"
        @confirm="handleConfirmEvolution"
        @cancel="handleCancelEvolution"
      />
    </section>

    <section v-else-if="modeValue === 'pokedex'" class="panel panel--pokedex">
      <PokedexPanel :pokedex="pokedex" :species="species" @back="handleBackToStory" />
    </section>

    <section v-else-if="modeValue === 'party' || modeValue === 'bag'" class="panel panel--party">
      <PartyMenuPanel
        :party="party"
        :inventory="inventory"
        :message="(gameState?.uiMessageLog ?? []).slice(-1)[0]"
        :allow-reorder="modeValue === 'party'"
        :summary-mode="modeValue === 'party'"
        @use-item="handleUseItemParty"
        @reorder="handleReorderParty"
        @back="modeValue === 'bag' ? handleCloseBag() : handleCloseParty()"
        @open-summary="handleOpenPokemonSummary"
      />
    </section>

    <section v-else-if="modeValue === 'pokemonSummary'" class="panel panel--party">
      <PokemonSummaryPanel
        :pokemon="selectedPokemon"
        @view-moves="handleOpenPokemonMoves"
        @back="handleClosePokemonSummary"
      />
    </section>

    <section v-else-if="modeValue === 'pokemonMoves'" class="panel panel--party">
      <PokemonMovesPanel
        :pokemon="selectedPokemon"
        :selected-move-index="selectedMoveIndex"
        :details-open="isMoveDetailsOpen"
        @back="handleClosePokemonMoves"
        @open-details="handleOpenMoveDetails"
        @close-details="handleCloseMoveDetails"
      />
    </section>

    <section v-else-if="modeValue === 'machines'" class="panel panel--machines">
      <MachinesPanel
        :machines="ownedMachines"
        :party="party"
        @teach="handleTeachMachine"
        @back="handleCloseMachines"
      />
    </section>

    <section v-else-if="modeValue === 'journal'" class="panel panel--journal">
      <JournalPanel
        :quests-active="quests.active"
        :quests-completed="quests.completed"
        :quest-defs="questDefsById"
        @back="handleCloseJournal"
      />
    </section>

    <section v-else-if="modeValue === 'menu'" class="panel panel--menu">
      <GlobalMenuPanel @select="handleMenuSelect" @close="handleCloseMenu" />
    </section>

    <section v-else-if="modeValue === 'saveLoad'" class="panel panel--save">
      <SaveLoadPanel
        :slots="saveSlots"
        @save="handleSaveGame"
        @load="handleLoadGame"
        @delete="handleDeleteSave"
        @back="handleCloseSaveLoad"
      />
    </section>

    <section v-else-if="modeValue === 'options'" class="panel panel--options">
      <OptionsPanel
        :options="options"
        @text-speed="handleSetTextSpeed"
        @auto-save="handleSetAutoSave"
        @confirm-actions="handleSetConfirmActions"
        @back="handleCloseOptions"
      />
    </section>

    <section v-else-if="modeValue === 'badges'" class="panel">
      <BadgesPanel
        :badges="badges"
        @back="handleCloseBadges"
        @grant="handleGrantBadge"
        @revoke="handleRevokeBadge"
      />
    </section>

    <section v-else-if="modeValue === 'keyItems'" class="panel">
      <KeyItemsPanel
        :items="keyItems"
        @back="handleCloseKeyItems"
        @grant="handleGrantKeyItem"
        @revoke="handleRevokeKeyItem"
      />
    </section>

    <section v-else-if="modeValue === 'hmMenu'" class="panel">
      <HMMenuPanel :hms="hmStatus" @back="handleCloseHMMenu" @use="handleUseHM" />
    </section>

    <section v-else-if="modeValue === 'progressLab'" class="panel">
      <ProgressLabPanel
        :badges="badges"
        :key-items="keyItems"
        :hms="progressHmStatus"
        :machine-shortcuts="machineShortcuts"
        :message="lastUiMessage"
        @back="handleCloseProgressLab"
        @grant-badge="handleGrantBadge"
        @remove-badge="handleRevokeBadge"
        @grant-all-badges="handleGrantAllBadges"
        @remove-all-badges="handleRemoveAllBadges"
        @grant-key-item="handleGrantKeyItem"
        @remove-key-item="handleRevokeKeyItem"
        @grant-all-rods="handleGrantAllRods"
        @remove-all-rods="handleRemoveAllRods"
        @use-hm="handleUseHM"
        @teach-hm="handleTeachHM"
        @open-hm-menu="handleOpenHMMenuFromLab"
        @open-encounter-lab="handleOpenEncounterLabFromLab"
        @reset-progress="handleResetProgress"
        @add-item="handleAddItem"
        @add-machine="handleAddMachine"
        @level-up-first="handleDebugLevelUpFirst"
        @set-level-first="handleDebugSetLevelFirst"
      />
    </section>

    <section v-else-if="modeValue === 'encounterLab'" class="panel">
      <EncounterLabPanel
        :zones="encounterZones"
        :selected-zone-id="gameState?.encounterLab.selectedZoneId ?? 'test_zone'"
        @back="handleCloseEncounterLab"
        @select-zone="handleSelectEncounterZone"
        @start="handleStartEncounter"
      />
    </section>

    <section v-else class="panel panel--story">
      <header class="story-header">
        <div>
          <p class="story-header__label">Treinador</p>
          <h2 class="story-header__name">{{ gameState?.player.name }}</h2>
        </div>
        <span class="story-header__tag">{{ gameState?.player.gender }}</span>
      </header>
      <PartyPanel v-if="party.length" :party="party" />
      <DialogueBox :paragraphs="currentScene.paragraphs" :text-speed="options.textSpeed" />
      <p v-if="uiMessage" class="story-message">{{ uiMessage }}</p>
      <ChoiceList
        :choices="currentScene.choices"
        :disabled="!currentScene.choices.length"
        @select="handleChoice"
      />
    </section>
    </template>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, type Ref } from 'vue';
import { storeToRefs } from 'pinia';
import DialogueBox from '../../ui/components/DialogueBox.vue';
import ChoiceList from '../../ui/components/ChoiceList.vue';
import PartyPanel from '../../ui/components/PartyPanel.vue';
import PartyMenuPanel from '../../ui/components/PartyMenuPanel.vue';
import BattlePanel from '../../ui/components/BattlePanel.vue';
import PCPanel from '../../ui/components/PCPanel.vue';
import MartPanel from '../../ui/components/MartPanel.vue';
import PokedexPanel from '../../ui/components/PokedexPanel.vue';
import MoveLearnPanel from '../../ui/components/MoveLearnPanel.vue';
import JournalPanel from '../../ui/components/JournalPanel.vue';
import GlobalMenuBar from '../../ui/components/GlobalMenuBar.vue';
import EvolutionPanel from '../../ui/components/EvolutionPanel.vue';
import GlobalMenuPanel from '../../ui/components/GlobalMenuPanel.vue';
import SaveLoadPanel from '../../ui/components/SaveLoadPanel.vue';
import OptionsPanel from '../../ui/components/OptionsPanel.vue';
import EncounterLabPanel from '../../ui/components/EncounterLabPanel.vue';
import HMMenuPanel from '../../ui/components/HMMenuPanel.vue';
import BadgesPanel from '../../ui/components/BadgesPanel.vue';
import KeyItemsPanel from '../../ui/components/KeyItemsPanel.vue';
import ProgressLabPanel from '../../ui/panels/ProgressLabPanel.vue';
import MachinesPanel from '../../ui/components/MachinesPanel.vue';
import PokemonSummaryPanel from '../../ui/panels/PokemonSummaryPanel.vue';
import PokemonMovesPanel from '../../ui/panels/PokemonMovesPanel.vue';
import { useGameStore } from '../stores/gameStore';
import type { GameState, PlayerGender } from '../../game/engine/gameState';
import type { MoveId } from '../../game/types/pokemon';
import type { ItemId } from '../../game/types/items';
import type { MachineId } from '../../game/types/machines';
import { allMachines, allMoves, allSpecies, getMachineCompatibility } from '../../data/firered/dexDB';
import { questDefsById } from '../../game/data/quests';
import { encounterZones } from '../../data/firered/encounters/zones';
import type { EncounterMethod } from '../../game/encounters/types';
import { HMS, type HMId } from '../../game/progress/hms';
import { BADGES, type BadgeId } from '../../game/progress/badges';
import { KEY_ITEMS, type KeyItemId } from '../../game/progress/keyItems';

const gameStore = useGameStore();
const storeRefs = storeToRefs(gameStore);
const mode = storeRefs.mode as Ref<GameState['mode']>;
const modeValue = computed<string>(() => mode.value as string);
const {
  currentScene,
  gameState,
  isActive,
  isInBattle,
  isInOverworld,
  party,
  battle,
  inventory,
  machines,
  box,
  money,
  pokedex,
  quests,
  uiMessage,
  lastUiMessage,
  saveSlots,
  options,
} = storeRefs;
const species = allSpecies;
const moveById = new Map(allMoves.map((move) => [move.id, move]));
const machinesCatalog = allMachines;

const machineInventory = computed(() => machines.value ?? {});
const machineTeach = computed(() => gameState.value?.machineTeach ?? null);
const ownedMachines = computed(() =>
  machinesCatalog
    .map((machine) => ({
      ...machine,
      qty: machineInventory.value[machine.itemId] ?? 0,
    }))
    .filter((machine) => machine.qty > 0),
);

const machineShortcuts = computed(() => {
  const shortcutIds = ['tm06', 'tm28', 'tm39', 'hm01', 'hm02', 'hm03'];
  return machinesCatalog
    .filter((machine) => shortcutIds.includes(machine.itemId))
    .map((machine) => ({ id: machine.itemId, label: `${machine.name} (${machine.moveId})` }));
});

const moveLearnQueue = computed(() => gameState.value?.moveLearnQueue ?? null);
const pendingEvolution = computed(() => gameState.value?.pendingEvolution ?? null);
const selectedPartyIndex = computed(() => gameState.value?.selectedPartyIndex ?? null);
const selectedPokemon = computed(() => {
  const idx = selectedPartyIndex.value;
  if (idx === null || !party.value) {
    return null;
  }
  return party.value[idx] ?? null;
});
const selectedMoveIndex = computed(() => gameState.value?.selectedMoveIndex ?? null);
const isMoveDetailsOpen = computed(() => gameState.value?.isMoveDetailsOpen ?? false);

const hmList = computed(() => Object.entries(HMS).map(([id, hm]) => ({ id: id as HMId, label: hm.label })));
const hmStatus = computed(() =>
  hmList.value.map((hm) => {
    const result = gameStore.canUseHM(hm.id);
    if (result.ok) {
      return { ...hm, ok: true as const };
    }

    if (result.reason === 'missing_badge') {
      const badgeName = BADGES.find((b) => b.id === result.detail)?.name ?? result.detail;
      return { ...hm, ok: false as const, reason: 'missing_badge' as const, displayReason: `Precisa da ${badgeName}` };
    }

    return { ...hm, ok: false as const, reason: 'missing_move' as const, displayReason: 'Sem Pokémon com o golpe' };
  }),
);

const progressHmStatus = computed(() =>
  hmList.value.map((hm) => {
    const result = gameStore.canUseHM(hm.id);
    if (result.ok) {
      const mon = gameState.value?.party[result.pokemonIndex];
      const monName = mon?.speciesName ?? 'Pokémon';
      return { ...hm, ok: true as const, status: `OK (${monName})` };
    }

    if (result.reason === 'missing_badge') {
      const badgeName = BADGES.find((b) => b.id === result.detail)?.name ?? result.detail;
      return { ...hm, ok: false as const, status: `Precisa da ${badgeName}` };
    }

    return { ...hm, ok: false as const, status: 'Sem Pokémon com o golpe' };
  }),
);

const badges = computed(() =>
  BADGES.map((badge) => ({
    id: badge.id as BadgeId,
    name: badge.name,
    obtained: gameStore.hasBadge(badge.id as BadgeId),
  })),
);

const keyItems = computed(() =>
  KEY_ITEMS.map((item) => ({
    id: item.id as KeyItemId,
    name: item.name,
    obtained: gameStore.hasKeyItem(item.id as KeyItemId),
  })),
);

const moveLearnPrompt = computed(() => {
  const teach = machineTeach.value;
  if (
    teach?.active &&
    teach.machineId &&
    teach.moveId &&
    teach.partyIndex !== null &&
    gameState.value
  ) {
    const member = gameState.value.party[teach.partyIndex];
    if (member) {
      const newMoveData = moveById.get(teach.moveId as MoveId);
      const machine = machinesCatalog.find((m) => m.itemId === teach.machineId);
      const newMove = {
        id: teach.moveId,
        name: newMoveData?.name ?? teach.moveId,
        type: newMoveData?.type ?? 'normal',
        category: newMoveData?.category ?? 'physical',
      };

      const currentMoves = member.moves.map((slot) => {
        const data = moveById.get(slot.id);
        return {
          id: slot.id,
          name: data?.name ?? slot.id,
          type: data?.type ?? 'normal',
          category: data?.category ?? 'physical',
          currentPp: slot.currentPp,
          maxPp: slot.maxPp,
        };
      });

      const subtitle = machine?.kind === 'hm'
        ? 'HMs não são consumidas.'
        : 'Ao confirmar, a TM será consumida.';

      return {
        kind: 'machine' as const,
        pokemonName: member.speciesName,
        currentMoves,
        newMove,
        title: `Esquecer um golpe para aprender ${newMove.name}?`,
        label: machine?.kind === 'hm' ? 'HM' : 'TM',
        subtitle,
        cancelLabel: 'Cancelar',
      };
    }
  }

  const queue = moveLearnQueue.value;
  if (!queue || !queue.active || queue.stage !== 'choose' || !queue.currentMoveId || !gameState.value) {
    return null;
  }

  const member = queue.pokemonPartyIndex !== null ? gameState.value.party[queue.pokemonPartyIndex] : null;
  if (!member) {
    return null;
  }

  const newMoveData = moveById.get(queue.currentMoveId as MoveId);
  const newMove = {
    id: queue.currentMoveId,
    name: newMoveData?.name ?? queue.currentMoveId,
    type: newMoveData?.type ?? 'normal',
    category: newMoveData?.category ?? 'physical',
  };

  const currentMoves = member.moves.map((slot) => {
    const data = moveById.get(slot.id);
    return {
      id: slot.id,
      name: data?.name ?? slot.id,
      type: data?.type ?? 'normal',
      category: data?.category ?? 'physical',
      currentPp: slot.currentPp,
      maxPp: slot.maxPp,
    };
  });

  return {
    kind: 'queue' as const,
    pokemonName: member.speciesName,
    currentMoves,
    newMove,
    title: `${member.speciesName} quer aprender ${newMove.name}`,
    label: 'Novo golpe',
    subtitle: 'Escolha um golpe para substituir ou cancele para não aprender.',
    cancelLabel: 'Não aprender',
  };
});

const pendingEvolutionNames = computed(() => {
  const pending = pendingEvolution.value;
  if (!pending) {
    return null;
  }
  const from = species.find((s) => s.id === pending.from);
  const to = species.find((s) => s.id === pending.to);
  if (!from || !to) {
    return null;
  }
  return { from: from.name, to: to.name };
});

const playerName = ref('');
const playerGender = ref<PlayerGender>('male');

const canStart = computed(() => playerName.value.trim().length > 0);
const isGameRunning = computed(() => isActive.value);

const handleStart = () => {
  if (!canStart.value) {
    return;
  }

  gameStore.startNewGame({
    name: playerName.value,
    gender: playerGender.value,
  });
};

const handleChoice = (index: number) => {
  gameStore.choose(index);
};

const handleBattleMove = (moveId: MoveId) => {
  gameStore.battleChooseMove(moveId);
};

const handleBattleItem = (itemId: ItemId) => {
  gameStore.battleUseItem(itemId);
};

const handleUseStruggle = () => {
  gameStore.battleUseStruggle();
};

const handleTryRun = () => {
  gameStore.battleTryRun();
};

const handleOpenSwitch = () => {
  gameStore.battleOpenSwitchMenu();
};

const handleChooseSwitch = (partyIndex: number) => {
  gameStore.battleChooseSwitch(partyIndex);
};

const handleCancelSwitch = () => {
  gameStore.battleCancelSwitch();
};

const handleTrainerNoSwitch = () => {
  gameStore.trainerPromptNoSwitch();
};

const handleTrainerSwitch = () => {
  gameStore.trainerPromptSwitch();
};

const handleConfirmEvolution = () => {
  gameStore.confirmEvolution();
};

const handleCancelEvolution = () => {
  gameStore.cancelEvolution();
};

const handleDeposit = (index: number) => {
  gameStore.pcDeposit(index);
};

const handleWithdraw = (index: number) => {
  gameStore.pcWithdraw(index);
};

const handleBackToCenter = () => {
  gameStore.closeService();
};

const handleBuy = (itemId: ItemId) => {
  gameStore.martBuy(itemId, 1);
};

const handleBackToStory = () => {
  gameStore.closeService();
};

const handleReplaceMovePrompt = (index: number) => {
  if (!moveLearnPrompt.value) {
    return;
  }

  if (moveLearnPrompt.value.kind === 'machine') {
    gameStore.confirmTeachMachine(index);
    return;
  }

  gameStore.confirmLearnMove(index);
};

const handleCancelMovePrompt = () => {
  if (!moveLearnPrompt.value) {
    return;
  }

  if (moveLearnPrompt.value.kind === 'machine') {
    gameStore.cancelTeachMachine();
    return;
  }

  gameStore.confirmLearnMove(null);
};

const handleOpenMenu = () => {
  gameStore.openMainMenu();
};

const handleCloseMenu = () => {
  gameStore.closeMainMenu();
};

const handleMenuSelect = (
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
    | 'progressLab'
    | 'keyItems'
    | 'close',
) => {
  gameStore.menuGoTo(target);
};

const handleSetTextSpeed = (value: 'slow' | 'mid' | 'fast') => {
  gameStore.setTextSpeed(value);
};

const handleSetAutoSave = (value: boolean) => {
  gameStore.setAutoSave(value);
};

const handleSetConfirmActions = (value: boolean) => {
  gameStore.setConfirmActions(value);
};

const handleCloseOptions = () => {
  gameStore.closeOptions();
};

const handleCloseEncounterLab = () => {
  gameStore.closeEncounterLab();
};

const handleCloseHMMenu = () => {
  gameStore.closeHMMenu();
};

const handleUseHM = (hmId: HMId) => {
  gameStore.useHM(hmId);
};

const handleCloseBadges = () => {
  gameStore.closeBadges();
};

const handleGrantBadge = (badgeId: BadgeId) => {
  gameStore.giveBadge(badgeId);
};

const handleRevokeBadge = (badgeId: BadgeId) => {
  gameStore.removeBadge(badgeId);
};

const handleGrantAllBadges = () => {
  gameStore.giveAllBadges();
};

const handleRemoveAllBadges = () => {
  gameStore.removeAllBadges();
};

const handleCloseKeyItems = () => {
  gameStore.closeKeyItems();
};

const handleGrantKeyItem = (keyItemId: KeyItemId) => {
  gameStore.giveKeyItem(keyItemId);
};

const handleRevokeKeyItem = (keyItemId: KeyItemId) => {
  gameStore.removeKeyItem(keyItemId);
};

const handleGrantAllRods = () => {
  gameStore.giveAllRods();
};

const handleRemoveAllRods = () => {
  gameStore.removeAllRods();
};

const handleTeachHM = (hmId: HMId) => {
  gameStore.teachHMToFirstPokemon(hmId);
};

const handleCloseProgressLab = () => {
  gameStore.closeProgressLab();
};

const handleOpenHMMenuFromLab = () => {
  const returnSceneId = gameState.value?.currentSceneId ?? null;
  if (!returnSceneId) {
    return;
  }
  gameStore.openHMMenu(returnSceneId);
};

const handleOpenEncounterLabFromLab = () => {
  const returnSceneId = gameState.value?.currentSceneId ?? null;
  if (!returnSceneId) {
    return;
  }
  gameStore.openEncounterLab(returnSceneId);
};

const handleResetProgress = () => {
  gameStore.resetProgress();
};

const handleAddItem = (itemId: ItemId) => {
  gameStore.addItem(itemId);
};

const handleAddMachine = (machineId: MachineId) => {
  gameStore.addMachine(machineId);
};

const handleDebugLevelUpFirst = () => {
  gameStore.debugLevelUpFirstPokemon();
};

const handleDebugSetLevelFirst = (level: number) => {
  gameStore.debugSetFirstPokemonLevel(level);
};

const handleSelectEncounterZone = (zoneId: string) => {
  gameStore.setEncounterZone(zoneId);
};

const handleStartEncounter = (method: EncounterMethod) => {
  gameStore.startEncounter(method);
};

const handleSaveGame = (slot: 1 | 2 | 3) => {
  gameStore.saveGame(slot);
};

const handleLoadGame = (slot: 1 | 2 | 3) => {
  gameStore.loadGame(slot);
};

const handleDeleteSave = (slot: 1 | 2 | 3) => {
  gameStore.deleteSave(slot);
};

const handleCloseSaveLoad = () => {
  gameStore.closeSaveLoad();
};

const handleUseItemParty = (itemId: ItemId, partyIndex: number) => {
  gameStore.useItemOnParty(itemId, partyIndex);
};

const handleReorderParty = (from: number, to: number) => {
  gameStore.reorderParty(from, to);
};

const handleCloseParty = () => {
  gameStore.closeParty();
};

const handleCloseBag = () => {
  gameStore.closeBag();
};

const handleOpenPokemonSummary = (partyIndex: number) => {
  gameStore.openPokemonSummary(partyIndex);
};

const handleClosePokemonSummary = () => {
  gameStore.closePokemonSummary();
};

const handleOpenPokemonMoves = () => {
  gameStore.openPokemonMoves();
};

const handleClosePokemonMoves = () => {
  gameStore.closePokemonMoves();
};

const handleOpenMoveDetails = (index: number) => {
  gameStore.openMoveDetails(index);
};

const handleCloseMoveDetails = () => {
  gameStore.closeMoveDetails();
};

const handleTeachMachine = (machineId: MachineId, partyIndex: number) => {
  gameStore.teachMachine(machineId, partyIndex);
};

const handleCloseMachines = () => {
  gameStore.closeMachines();
};

const handleCloseJournal = () => {
  gameStore.closeJournal();
};
</script>

<style scoped>
.panel--battle {
  width: min(720px, 100%);
  padding: 0;
  background: transparent;
  box-shadow: none;
}

.panel--pc,
.panel--mart {
  width: min(720px, 100%);
}

.panel--menu-overlay {
  width: 100%;
  background: transparent;
  box-shadow: none;
  padding: 0;
}

.page {
  padding: 2rem;
  display: flex;
  justify-content: center;
}

.panel {
  width: min(640px, 100%);
  background: #ffffff;
  border-radius: 1rem;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.08);
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.panel__cta {
  align-self: flex-end;
  padding: 0.75rem 1.5rem;
  border-radius: 999px;
  border: none;
  background: #2563eb;
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
}

.panel__cta:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.95rem;
}

.field input,
.field select {
  border-radius: 0.5rem;
  border: 1px solid #d4d4d8;
  padding: 0.65rem 0.75rem;
}

.story-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.story-header__label {
  margin: 0;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
}

.story-header__name {
  margin: 0;
}

.story-header__tag {
  padding: 0.35rem 0.75rem;
  border-radius: 999px;
  background: #e0f2fe;
  color: #0369a1;
  font-size: 0.85rem;
}

.story-message {
  margin: 0;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fcd34d;
  font-weight: 600;
}
</style>
