<template>
  <div class="key-items">
    <header class="key-items__header">
      <div>
        <p class="key-items__eyebrow">Progresso</p>
        <h2 class="key-items__title">Key Items</h2>
      </div>
      <button type="button" class="key-items__close" @click="$emit('back')">Voltar</button>
    </header>

    <div class="key-items__grid">
      <article v-for="item in items" :key="item.id" class="key-item-card">
        <div class="key-item-card__icon" :class="item.obtained ? 'key-item-card__icon--on' : 'key-item-card__icon--off'">
          ◆
        </div>
        <div class="key-item-card__body">
          <h3 class="key-item-card__title">{{ item.name }}</h3>
          <p :class="['key-item-card__status', item.obtained ? 'key-item-card__status--on' : 'key-item-card__status--off']">
            {{ item.obtained ? 'Possui' : 'Não possui' }}
          </p>
          <div class="key-item-card__actions">
            <button type="button" class="key-item-card__btn" @click="$emit('grant', item.id)">Conceder</button>
            <button type="button" class="key-item-card__btn key-item-card__btn--secondary" @click="$emit('revoke', item.id)">
              Remover
            </button>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { KeyItemId } from '../../game/progress/keyItems';

defineProps<{
  items: { id: KeyItemId; name: string; obtained: boolean }[];
}>();

defineEmits<{
  (e: 'back'): void;
  (e: 'grant', id: KeyItemId): void;
  (e: 'revoke', id: KeyItemId): void;
}>();
</script>

<style scoped>
.key-items {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.key-items__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.key-items__eyebrow {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  font-size: 0.78rem;
}

.key-items__title {
  margin: 0.15rem 0 0;
}

.key-items__close {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  padding: 0.5rem 0.9rem;
  border-radius: 0.65rem;
  cursor: pointer;
}

.key-items__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 0.9rem;
}

.key-item-card {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.75rem;
  align-items: center;
  padding: 0.85rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.85rem;
  background: linear-gradient(135deg, #ecfeff 0%, #f8fafc 100%);
}

.key-item-card__icon {
  width: 48px;
  height: 48px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-size: 1.1rem;
  font-weight: 700;
  border: 2px solid #cbd5e1;
  color: #334155;
  background: #e2e8f0;
}

.key-item-card__icon--on {
  border-color: #0ea5e9;
  background: #e0f2fe;
  color: #075985;
}

.key-item-card__icon--off {
  opacity: 0.5;
}

.key-item-card__body {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.key-item-card__title {
  margin: 0;
  font-size: 1.05rem;
}

.key-item-card__status {
  margin: 0;
  font-size: 0.9rem;
}

.key-item-card__status--on {
  color: #15803d;
}

.key-item-card__status--off {
  color: #b91c1c;
}

.key-item-card__actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.25rem;
}

.key-item-card__btn {
  border: 1px solid #0ea5e9;
  background: #0ea5e9;
  color: #ffffff;
  padding: 0.45rem 0.85rem;
  border-radius: 0.6rem;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.9rem;
}

.key-item-card__btn--secondary {
  border-color: #cbd5e1;
  background: #e2e8f0;
  color: #0f172a;
}
</style>
