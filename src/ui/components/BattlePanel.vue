<template>
  <section class="battle-panel">
    <header class="battle-panel__header">
      <h2>{{ battleTitle }}</h2>
      <p class="battle-panel__phase">Fase: {{ battle.phase }}</p>
    </header>

    <div class="battle-panel__sides">
      <article class="battle-side">
        <h3>Seu Pokémon</h3>
        <p class="battle-side__name">
          {{ playerPokemon.speciesName }} <span>Lv. {{ playerPokemon.level }}</span>
          <StatusBadges
            :status="playerPokemon.status"
            :seeded="!!playerPokemon.seededBy"
            :seeded-by="playerPokemon.seededBy"
            :volatiles="playerPokemon.volatiles"
          />
        </p>
        <p class="battle-side__hp">HP {{ playerPokemon.currentHp }} / {{ playerPokemon.maxHp }}</p>
      </article>

      <article class="battle-side battle-side--enemy">
        <h3>Inimigo</h3>
        <p class="battle-side__name">
          {{ enemyPokemon.speciesName }} <span>Lv. {{ enemyPokemon.level }}</span>
          <StatusBadges
            :status="enemyPokemon.status"
            :seeded="!!enemyPokemon.seededBy"
            :seeded-by="enemyPokemon.seededBy"
            :volatiles="enemyPokemon.volatiles"
          />
        </p>
        <p class="battle-side__hp">HP {{ enemyPokemon.currentHp }} / {{ enemyPokemon.maxHp }}</p>
      </article>
    </div>

    <section class="battle-log">
      <p v-for="(entry, index) in battle.log" :key="index">{{ entry }}</p>
    </section>

    <section v-if="battle.phase !== 'FINISHED'" class="battle-actions">
      <template v-if="isSwitching">
        <SwitchPanel
          :party="party"
          :active-index="battle.playerActiveIndex"
          :forced="battle.phase === 'FORCED_SWITCH'"
          @select="selectSwitch"
          @back="cancelSwitch"
        />
      </template>

      <template v-else-if="isChoosingMove">
        <p class="battle-actions__label">Escolha o golpe:</p>
        <template v-if="hasUsableMoves">
          <ul class="battle-moves">
            <li v-for="move in battle.playerMoves" :key="move.slotIndex">
              <button
                type="button"
                class="battle-button"
                :disabled="move.currentPp <= 0"
                @click="selectMove(move.id)">
                {{ move.name }} ({{ move.type }}) — PP {{ move.currentPp }}/{{ move.maxPp }}
              </button>
            </li>
          </ul>
          <button type="button" class="battle-button battle-button--ghost" @click="resetSelection">Voltar</button>
        </template>
        <template v-else>
          <p class="battle-actions__label">Sem PP! Use Struggle.</p>
          <div class="battle-actions__grid">
            <button type="button" class="battle-button" @click="useStruggle">Usar Struggle</button>
            <button type="button" class="battle-button battle-button--ghost" @click="resetSelection">Voltar</button>
          </div>
        </template>
      </template>

      <template v-else-if="isChoosingItem">
        <p class="battle-actions__label">Escolha um item:</p>
        <ul class="battle-items">
          <li v-for="item in availableItems" :key="item.id" class="battle-items__item">
            <div>
              <p class="battle-items__name">{{ item.name }} (x{{ item.count }})</p>
              <small class="battle-items__desc">{{ item.description }}</small>
            </div>
            <button
              type="button"
              class="battle-button"
              :disabled="item.count <= 0"
              @click="selectItem(item.id)">
              Usar
            </button>
          </li>
        </ul>
        <button type="button" class="battle-button battle-button--ghost" @click="resetSelection">Voltar</button>
      </template>

      <template v-else-if="isChoosingBall">
        <p class="battle-actions__label">Escolha a Poké Bola:</p>
        <ul class="battle-items">
          <li v-for="item in availableBalls" :key="item.id" class="battle-items__item">
            <div>
              <p class="battle-items__name">{{ item.name }} (x{{ item.count }})</p>
              <small class="battle-items__desc">{{ item.description }}</small>
            </div>
            <button
              type="button"
              class="battle-button"
              :disabled="item.count <= 0"
              @click="selectItem(item.id)">
              Lançar
            </button>
          </li>
        </ul>
        <button type="button" class="battle-button battle-button--ghost" @click="resetSelection">Voltar</button>
      </template>

      <template v-else-if="isTrainerSendPrompt">
        <p class="battle-actions__label">O treinador vai enviar outro Pokémon. Trocar agora?</p>
        <div class="battle-actions__grid">
          <button type="button" class="battle-button" @click="chooseTrainerSwitch">
            Trocar Pokémon
          </button>
          <button type="button" class="battle-button battle-button--ghost" @click="chooseTrainerNoSwitch">
            Continuar batalha
          </button>
        </div>
      </template>

      <template v-else>
        <div class="battle-actions__grid">
          <button type="button" class="battle-button" @click="showMoveSelection">Atacar</button>
          <button
            v-if="battle.kind === 'wild'"
            type="button"
            class="battle-button battle-button--secondary"
            @click="showBallSelection">
            Lançar Poké Bola
          </button>
          <button
            v-if="battle.kind === 'wild'"
            type="button"
            class="battle-button battle-button--ghost"
            @click="tryRun">
            Fugir
          </button>
          <button type="button" class="battle-button battle-button--secondary" @click="showItemSelection">
            Usar item
          </button>
          <button type="button" class="battle-button battle-button--ghost" @click="openSwitchMenu">
            Pokémon
          </button>
        </div>
      </template>
    </section>

    <section v-else class="battle-finished">
      <p>Batalha finalizada. Retornando à história...</p>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { BattleState } from '../../game/types/battle';
import type { MoveId } from '../../game/types/pokemon';
import type { Inventory, ItemId } from '../../game/types/items';
import { fireRedItems } from '@/data/firered/items/items';
import type { PartyPokemon } from '../../game/types/pokemon';
import SwitchPanel from './SwitchPanel.vue';
import StatusBadges from './StatusBadges.vue';

const props = defineProps<{ battle: BattleState; inventory: Inventory; party: PartyPokemon[] }>();
const emit = defineEmits<{
  chooseMove: [moveId: MoveId];
  useItem: [itemId: ItemId];
  useStruggle: [];
  tryRun: [];
  chooseSwitch: [partyIndex: number];
  openSwitchMenu: [];
  cancelSwitch: [];
  trainerPromptNoSwitch: [];
  trainerPromptSwitch: [];
}>();

const isChoosingMove = ref(false);
const isChoosingItem = ref(false);
const isChoosingBall = ref(false);
const isSwitching = computed(() => props.battle.phase === 'CHOOSING_SWITCH' || props.battle.phase === 'FORCED_SWITCH');
const isTrainerSendPrompt = computed(() => props.battle.phase === 'TRAINER_SEND_PROMPT');

const battleTitle = computed(() =>
  props.battle.kind === 'trainer'
    ? `Batalha contra ${props.battle.trainerName ?? 'treinador'}`
    : 'Batalha Selvagem',
);

const playerPokemon = computed(() => props.battle.player.pokemon);
const enemyPokemon = computed(() => props.battle.enemy.pokemon);

const availableItems = computed(() =>
  fireRedItems.map((item) => ({
    ...item,
    count: props.inventory[item.id] ?? 0,
  })),
);

const availableBalls = computed(() =>
  availableItems.value.filter((item) => item.kind === 'capture'),
);

const hasUsableMoves = computed(() => props.battle.playerMoves.some((move) => move.currentPp > 0));

const resetSelection = () => {
  isChoosingMove.value = false;
  isChoosingItem.value = false;
  isChoosingBall.value = false;
};

const showMoveSelection = () => {
  isChoosingItem.value = false;
  isChoosingBall.value = false;
  isChoosingMove.value = true;
};

const showItemSelection = () => {
  isChoosingMove.value = false;
  isChoosingBall.value = false;
  isChoosingItem.value = true;
};

const showBallSelection = () => {
  isChoosingMove.value = false;
  isChoosingItem.value = false;
  isChoosingBall.value = true;
};

const selectMove = (moveId: MoveId) => {
  emit('chooseMove', moveId);
  resetSelection();
};

const selectItem = (itemId: ItemId) => {
  emit('useItem', itemId);
  resetSelection();
};

const selectSwitch = (index: number) => {
  emit('chooseSwitch', index);
  resetSelection();
};

const tryRun = () => {
  emit('tryRun');
  resetSelection();
};

const useStruggle = () => {
  emit('useStruggle');
  resetSelection();
};

const cancelSwitch = () => {
  emit('cancelSwitch');
  resetSelection();
};

const chooseTrainerNoSwitch = () => {
  emit('trainerPromptNoSwitch');
  resetSelection();
};

const chooseTrainerSwitch = () => {
  emit('trainerPromptSwitch');
  resetSelection();
};

const openSwitchMenu = () => {
  resetSelection();
  emit('openSwitchMenu');
};

watch(
  () => props.battle.phase,
  (phase) => {
    if (phase !== 'CHOOSING_MOVE') {
      isChoosingMove.value = false;
    }
    if (phase === 'FINISHED') {
      isChoosingItem.value = false;
      isChoosingBall.value = false;
    }
    if (phase === 'TRAINER_SEND_PROMPT') {
      resetSelection();
    }
    if (phase !== 'CHOOSING_SWITCH' && phase !== 'FORCED_SWITCH') {
      // no local toggle; rely on phase for rendering
    }
  },
);
</script>

<style scoped>
.battle-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  border-radius: 1rem;
  background: #0f172a;
  color: #f8fafc;
}

.battle-panel__header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.battle-panel__phase {
  font-size: 0.9rem;
  color: #94a3b8;
}

.battle-panel__sides {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

.battle-side {
  padding: 1rem;
  border-radius: 0.75rem;
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(148, 163, 184, 0.2);
}

.battle-side--enemy {
  background: rgba(190, 24, 93, 0.1);
}

.battle-side__name {
  margin: 0.25rem 0;
  font-weight: 600;
}

.battle-side__name span {
  font-size: 0.85rem;
  color: #94a3b8;
}

.battle-side__hp {
  margin: 0;
}

.battle-log {
  min-height: 100px;
  padding: 1rem;
  border-radius: 0.75rem;
  background: rgba(15, 23, 42, 0.5);
  border: 1px solid rgba(148, 163, 184, 0.2);
}

.battle-actions {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.battle-actions__grid {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
}

.battle-button {
  padding: 0.75rem 1rem;
  border: none;
  border-radius: 0.75rem;
  background: #38bdf8;
  color: #0f172a;
  font-weight: 600;
  cursor: pointer;
}

.battle-moves {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.battle-actions__label {
  margin: 0;
  font-weight: 600;
}

.battle-items {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.battle-items__item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  border-radius: 0.75rem;
  background: rgba(15, 23, 42, 0.5);
  border: 1px solid rgba(148, 163, 184, 0.2);
  gap: 1rem;
}

.battle-items__name {
  margin: 0;
  font-weight: 600;
}

.battle-items__desc {
  color: #cbd5e1;
}

.battle-button--secondary {
  background: #fbbf24;
}

.battle-button--ghost {
  background: transparent;
  color: #f8fafc;
  border: 1px solid rgba(148, 163, 184, 0.4);
}

.battle-finished {
  padding: 1rem;
  border-radius: 0.75rem;
  background: rgba(34, 197, 94, 0.15);
}
</style>
