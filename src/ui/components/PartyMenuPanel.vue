<template>
  <div class="party-menu">
    <header class="party-menu__header">
      <h2>Party</h2>
      <p v-if="message" class="party-menu__message">{{ message }}</p>
    </header>

    <div class="party-menu__content">
      <div class="party-menu__column">
        <h3>Pokémon</h3>
        <ul class="party-list">
          <li
            v-for="(mon, idx) in party"
            :key="mon.id"
            :class="['party-item', { 'party-item--selected': idx === selectedPokemon } ]"
            @click="handleSelect(idx)"
          >
            <div class="party-item__top">
              <span class="party-item__name">{{ mon.speciesName }}</span>
              <span class="party-item__level">Lv. {{ mon.level }}</span>
              <span v-if="mon.status !== 'none'" class="party-item__status">{{ statusLabel(mon.status) }}</span>
            </div>
            <div class="party-item__hp">HP {{ mon.currentHp }} / {{ mon.maxHp }}</div>
          </li>
        </ul>
      </div>

      <div v-if="!summaryMode" class="party-menu__column">
        <h3>Itens</h3>
        <ul class="item-list">
          <li
            v-for="item in availableItems"
            :key="item.id"
            :class="['item-entry', { 'item-entry--selected': item.id === selectedItem } ]"
            @click="selectedItem = item.id"
          >
            <div class="item-entry__name">{{ item.name }} (x{{ item.qty }})</div>
            <p class="item-entry__desc">{{ item.description }}</p>
          </li>
        </ul>
      </div>
    </div>

    <section v-if="selectedMon && !summaryMode" class="party-menu__details">
      <p class="party-menu__ability"><strong>Habilidade:</strong> {{ abilityLabel }}</p>
      <p class="party-menu__nature"><strong>Nature:</strong> {{ natureLabel }}</p>
      <details class="party-menu__advanced">
        <summary>Detalhes avançados</summary>
        <p class="party-menu__ivs">IVs: {{ ivSummary }}</p>
      </details>
    </section>

    <footer class="party-menu__actions">
      <template v-if="summaryMode">
        <button type="button" class="btn-secondary" @click="$emit('back')">Voltar</button>
      </template>
      <template v-else>
        <button type="button" @click="emitUse" :disabled="!canUse">Usar</button>
        <button
          type="button"
          class="btn-secondary"
          :disabled="!availableStones.length"
          @click="showStoneModal = true"
        >
          Usar Item (pedras)
        </button>
        <button type="button" class="btn-secondary" @click="moveUp" :disabled="!canMoveUp">Mover para cima</button>
        <button type="button" class="btn-secondary" @click="moveDown" :disabled="!canMoveDown">Mover para baixo</button>
        <button type="button" class="btn-secondary" @click="$emit('back')">Voltar</button>
      </template>
    </footer>

    <div v-if="showStoneModal" class="stone-modal">
      <div class="stone-modal__card">
        <header class="stone-modal__header">
          <h3>Escolha uma pedra</h3>
          <button type="button" class="btn-secondary" @click="showStoneModal = false">Fechar</button>
        </header>
        <p v-if="!availableStones.length" class="stone-modal__empty">Nenhuma pedra disponível.</p>
        <ul v-else class="stone-list">
          <li v-for="stone in availableStones" :key="stone.id" class="stone-entry">
            <div>
              <strong>{{ stone.name }}</strong>
              <p class="item-entry__desc">{{ stone.description }}</p>
            </div>
            <div class="stone-entry__actions">
              <span class="stone-entry__qty">x{{ stone.qty }}</span>
              <button type="button" @click="emitStoneUse(stone.id)">Usar</button>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Inventory, ItemId } from '@/game/types/items';
import type { PartyPokemon } from '@/game/types/pokemon';
import { fireRedItems } from '@/data/firered/items/items';
import { getStatusLabel } from '@/game/systems/battle/status';
import { getNatureName } from '@/game/core/statsGen3';

const props = withDefaults(
  defineProps<{
    party: PartyPokemon[];
    inventory: Inventory;
    message?: string;
    allowReorder?: boolean;
    summaryMode?: boolean;
  }>(),
  {
    allowReorder: true,
    summaryMode: false,
  },
);

const emit = defineEmits<{
  (e: 'use-item', itemId: ItemId, partyIndex: number): void;
  (e: 'reorder', from: number, to: number): void;
  (e: 'back'): void;
  (e: 'open-summary', partyIndex: number): void;
}>();

const selectedPokemon = ref(0);
const selectedItem = ref<ItemId | null>(null);
const showStoneModal = ref(false);
const selectedMon = computed(() => props.party[selectedPokemon.value]);

const statusLabel = (status: PartyPokemon['status']) => getStatusLabel(status);
const abilityLabel = computed(() => {
  const id = selectedMon.value?.abilityId;
  if (!id) return '—';
  return id
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
});
const natureLabel = computed(() => (selectedMon.value ? getNatureName(selectedMon.value.natureId) : '—'));
const ivSummary = computed(() =>
  selectedMon.value
    ? `HP ${selectedMon.value.ivs.hp} / Atk ${selectedMon.value.ivs.atk} / Def ${selectedMon.value.ivs.def} / SpA ${selectedMon.value.ivs.spa} / SpD ${selectedMon.value.ivs.spd} / Spe ${selectedMon.value.ivs.spe}`
    : '',
);

const availableItems = computed(() =>
  props.summaryMode
    ? []
    : fireRedItems
        .filter((item) => item.kind !== 'evo-stone')
        .map((item) => ({ ...item, qty: props.inventory[item.id] ?? 0 }))
        .filter((item) => item.qty > 0),
);

const availableStones = computed(() =>
  props.summaryMode
    ? []
    : fireRedItems
        .filter((item) => item.kind === 'evo-stone')
        .map((item) => ({ ...item, qty: props.inventory[item.id] ?? 0 }))
        .filter((item) => item.qty > 0),
);

const canUse = computed(
  () => !props.summaryMode && selectedItem.value !== null && selectedPokemon.value >= 0 && selectedPokemon.value < props.party.length,
);

const canMoveUp = computed(() => props.allowReorder && selectedPokemon.value > 0);
const canMoveDown = computed(
  () => props.allowReorder && selectedPokemon.value >= 0 && selectedPokemon.value < props.party.length - 1,
);

const emitUse = () => {
  if (!canUse.value || selectedItem.value === null) {
    return;
  }
  emit('use-item', selectedItem.value, selectedPokemon.value);
};

const emitStoneUse = (itemId: ItemId) => {
  emit('use-item', itemId, selectedPokemon.value);
  showStoneModal.value = false;
};

const moveUp = () => {
  if (!canMoveUp.value) return;
  emit('reorder', selectedPokemon.value, selectedPokemon.value - 1);
  selectedPokemon.value = selectedPokemon.value - 1;
};

const moveDown = () => {
  if (!canMoveDown.value) return;
  emit('reorder', selectedPokemon.value, selectedPokemon.value + 1);
  selectedPokemon.value = selectedPokemon.value + 1;
};

const handleSelect = (idx: number) => {
  selectedPokemon.value = idx;
  if (props.summaryMode) {
    emit('open-summary', idx);
  }
};
</script>

<style scoped>
.party-menu {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.party-menu__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.party-menu__message {
  margin: 0;
  color: #16a34a;
  font-weight: 600;
}

.party-menu__content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}

.party-list,
.item-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.party-item,
.item-entry {
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 0.75rem;
  cursor: pointer;
}

.party-item--selected,
.item-entry--selected {
  border-color: #2563eb;
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.15);
}

.party-item__top {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  justify-content: space-between;
}

.party-item__name {
  font-weight: 700;
}

.party-item__level,
.party-item__status,
.party-item__hp {
  font-size: 0.9rem;
}

.party-item__status {
  background: #fee2e2;
  padding: 0.1rem 0.35rem;
  border-radius: 0.5rem;
  color: #b91c1c;
}

.item-entry__name {
  font-weight: 700;
}

.item-entry__desc {
  margin: 0.25rem 0 0;
  color: #4b5563;
  font-size: 0.9rem;
}

.party-menu__actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
}

.party-menu__details {
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 0.75rem 1rem;
  background: #f8fafc;
}

.party-menu__nature {
  margin: 0 0 0.35rem;
}

.party-menu__ability {
  margin: 0 0 0.35rem;
}

.party-menu__advanced {
  margin: 0;
  color: #111827;
}

.party-menu__ivs {
  margin: 0.35rem 0 0;
  font-size: 0.9rem;
  color: #374151;
}

button {
  padding: 0.6rem 1.2rem;
  border: none;
  border-radius: 0.5rem;
  background: #2563eb;
  color: #fff;
  cursor: pointer;
  font-weight: 600;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-secondary {
  background: #e5e7eb;
  color: #111827;
}

.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.stone-modal {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem;
  z-index: 10;
}

.stone-modal__card {
  background: #ffffff;
  border-radius: 0.75rem;
  padding: 1rem;
  width: min(520px, 100%);
  box-shadow: 0 25px 50px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.stone-modal__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stone-modal__empty {
  margin: 0;
  color: #475569;
}

.stone-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.stone-entry {
  border: 1px solid #e5e7eb;
  border-radius: 0.65rem;
  padding: 0.75rem;
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  align-items: center;
}

.stone-entry__actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.stone-entry__qty {
  font-weight: 700;
}
</style>
