<template>
  <div class="move-learn">
    <header class="move-learn__header">
      <div>
        <p class="move-learn__label">{{ labelText }}</p>
        <h2 class="move-learn__title">{{ titleText }}</h2>
        <p class="move-learn__meta">{{ newMove.type }} · {{ newMove.category }}</p>
      </div>
    </header>

    <p class="move-learn__subtitle">{{ subtitleText }}</p>

    <div class="move-learn__new-move">
      <strong>{{ newMove.name }}</strong>
      <span class="pill">{{ newMove.type }} • {{ newMove.category }}</span>
    </div>

    <div class="move-learn__moves">
      <button
        v-for="(move, index) in currentMoves"
        :key="move.id"
        type="button"
        class="move-learn__button"
        @click="$emit('replace', index)"
      >
        <span class="move-learn__button-title">Substituir {{ move.name }} ({{ index + 1 }})</span>
        <span class="move-learn__button-meta">
          {{ move.type }} • {{ move.category }} • PP {{ move.currentPp }}/{{ move.maxPp }}
        </span>
      </button>
    </div>

    <button type="button" class="move-learn__cancel" @click="$emit('cancel')">{{ cancelText }}</button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  pokemonName: string;
  currentMoves: Array<{
    id: string;
    name: string;
    type: string;
    category: string;
    currentPp: number;
    maxPp: number;
  }>;
  newMove: {
    id: string;
    name: string;
    type: string;
    category: string;
  };
  title?: string;
  label?: string;
  subtitle?: string;
  cancelLabel?: string;
}

const props = defineProps<Props>();

const titleText = computed(() => props.title ?? `${props.pokemonName} quer aprender ${props.newMove.name}`);
const subtitleText = computed(
  () => props.subtitle ?? 'Escolha um golpe para substituir ou cancele para não aprender.',
);
const labelText = computed(() => props.label ?? 'Novo golpe');
const cancelText = computed(() => props.cancelLabel ?? 'Não aprender');

defineEmits<{ replace: [index: number]; cancel: [] }>();
</script>

<style scoped>
.move-learn {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.move-learn__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.move-learn__label {
  margin: 0;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
}

.move-learn__title {
  margin: 0;
}

.move-learn__subtitle {
  margin: 0;
  color: #475569;
}

.move-learn__new-move {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.move-learn__moves {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.move-learn__button {
  padding: 0.75rem 1rem;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  cursor: pointer;
  text-align: left;
  font-weight: 600;
}

.move-learn__button-title {
  display: block;
}

.move-learn__button-meta {
  display: block;
  font-size: 0.85rem;
  color: #475569;
}

.move-learn__cancel {
  align-self: flex-start;
  border: none;
  background: #fee2e2;
  color: #b91c1c;
  padding: 0.65rem 1rem;
  border-radius: 0.75rem;
  cursor: pointer;
  font-weight: 700;
}

.move-learn__meta {
  margin: 0.25rem 0 0;
  color: #475569;
}

.pill {
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  background: #e2e8f0;
  color: #0f172a;
  font-size: 0.85rem;
  font-weight: 600;
}
</style>
