<template>
  <div class="backdrop" @click.self="$emit('close')">
    <div class="card">
      <header class="card__header">
        <div>
          <p class="card__label">Detalhes do Move</p>
          <h3 class="card__title">{{ moveName }}</h3>
          <p class="card__subtitle">Tipo {{ moveTypeLabel }} · {{ categoryLabel }}</p>
        </div>
        <button type="button" class="button button--ghost" @click="$emit('close')">Fechar</button>
      </header>

      <dl class="card__grid">
        <div class="card__row">
          <dt>Poder</dt>
          <dd>{{ powerLabel }}</dd>
        </div>
        <div class="card__row">
          <dt>Precisão</dt>
          <dd>{{ accuracyLabel }}</dd>
        </div>
        <div class="card__row">
          <dt>PP</dt>
          <dd>{{ ppLabel }}</dd>
        </div>
      </dl>

      <p class="card__description">{{ descriptionLabel }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { MoveSlot } from '@/game/types/pokemon';
import type { MoveData } from '@/game/types/pokemon';

const props = defineProps<{
  moveSlot: MoveSlot | null;
  moveDef: MoveData | null | undefined;
  categoryLabel: string;
}>();

const moveName = computed(() => props.moveDef?.name ?? props.moveSlot?.id ?? '—');
const moveTypeLabel = computed(() => props.moveDef?.type ?? '—');
const powerLabel = computed(() => (props.moveDef?.power != null ? props.moveDef.power : '—'));
const accuracyLabel = computed(() =>
  props.moveDef?.accuracy != null ? `${Math.round(props.moveDef.accuracy)}%` : '—',
);
const ppLabel = computed(() => {
  if (!props.moveSlot) return '—';
  return `${props.moveSlot.currentPp} / ${props.moveSlot.maxPp}`;
});
const descriptionLabel = computed(() => (props.moveDef as unknown as { description?: string } | null)?.description ?? '(sem descrição)');
</script>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.65);
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem;
  z-index: 30;
}

.card {
  background: #ffffff;
  border-radius: 0.85rem;
  padding: 1rem 1.25rem;
  width: min(420px, 100%);
  box-shadow: 0 25px 60px rgba(15, 23, 42, 0.25);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.card__header {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  align-items: flex-start;
}

.card__label {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  font-size: 0.8rem;
}

.card__title {
  margin: 0.1rem 0 0.15rem;
}

.card__subtitle {
  margin: 0;
  color: #475569;
  font-weight: 600;
}

.card__grid {
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 0.35rem 0.75rem;
}

.card__row {
  display: flex;
  justify-content: space-between;
  padding: 0.4rem 0.55rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.65rem;
  background: #f8fafc;
}

.card__row dt {
  margin: 0;
  color: #0f172a;
  font-weight: 700;
}

.card__row dd {
  margin: 0;
  color: #334155;
  font-weight: 600;
}

.card__description {
  margin: 0.25rem 0 0;
  color: #0f172a;
}

.button {
  padding: 0.55rem 1rem;
  border: none;
  border-radius: 0.65rem;
  background: #2563eb;
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}

.button--ghost {
  background: #e2e8f0;
  color: #0f172a;
}
</style>
