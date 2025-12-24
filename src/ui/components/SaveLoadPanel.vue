<template>
  <section class="save-load">
    <header class="save-load__header">
      <h2>Salvar / Carregar</h2>
      <button type="button" class="save-load__close" @click="$emit('back')">Voltar</button>
    </header>

    <div class="save-load__grid">
      <article v-for="slot in slots" :key="slot.slot" class="slot">
        <header class="slot__header">
          <h3>Slot {{ slot.slot }}</h3>
          <p class="slot__meta" v-if="slot.exists">
            Salvo: {{ formatDate(slot.meta?.savedAt) }}
            <span v-if="slot.meta?.locationId"> — Local: {{ slot.meta.locationId }}</span>
          </p>
          <p class="slot__meta slot__meta--empty" v-else>Vazio</p>
        </header>
        <div class="slot__actions">
          <button type="button" class="btn" @click="$emit('save', slot.slot)">Salvar</button>
          <button type="button" class="btn btn-secondary" :disabled="!slot.exists" @click="$emit('load', slot.slot)">
            Carregar
          </button>
          <button type="button" class="btn btn-ghost" :disabled="!slot.exists" @click="$emit('delete', slot.slot)">
            Apagar
          </button>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { SaveSlot } from '@/game/persistence/saveSystem';

defineProps<{
  slots: Array<{
    slot: SaveSlot;
    exists: boolean;
    meta: { savedAt: string; locationId?: string | null } | null;
  }>;
}>();

defineEmits<{
  (e: 'save', slot: SaveSlot): void;
  (e: 'load', slot: SaveSlot): void;
  (e: 'delete', slot: SaveSlot): void;
  (e: 'back'): void;
}>();

const formatDate = (iso?: string) => {
  if (!iso) return '';
  const date = new Date(iso);
  return date.toLocaleString();
};
</script>

<style scoped>
.save-load {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.save-load__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.save-load__close {
  border: 1px solid #e5e7eb;
  background: #f8fafc;
  border-radius: 0.5rem;
  padding: 0.5rem 0.9rem;
  cursor: pointer;
}

.save-load__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1rem;
}

.slot {
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 0.85rem;
  background: #fff;
}

.slot__header {
  margin-bottom: 0.75rem;
}

.slot__meta {
  margin: 0.25rem 0 0;
  color: #4b5563;
  font-size: 0.9rem;
}

.slot__meta--empty {
  color: #9ca3af;
}

.slot__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.btn {
  padding: 0.55rem 1rem;
  border-radius: 0.65rem;
  border: none;
  background: #2563eb;
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}

.btn-secondary {
  background: #e5e7eb;
  color: #0f172a;
}

.btn-ghost {
  background: transparent;
  color: #0f172a;
  border: 1px solid #e5e7eb;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
