<template>
  <div class="badges">
    <header class="badges__header">
      <div>
        <p class="badges__eyebrow">Progresso</p>
        <h2 class="badges__title">Badges</h2>
      </div>
      <button type="button" class="badges__close" @click="$emit('back')">Voltar</button>
    </header>

    <div class="badges__grid">
      <article v-for="badge in badges" :key="badge.id" class="badge-card">
        <div class="badge-card__icon" :class="badge.obtained ? 'badge-card__icon--on' : 'badge-card__icon--off'">
          ★
        </div>
        <div class="badge-card__body">
          <h3 class="badge-card__title">{{ badge.name }}</h3>
          <p :class="['badge-card__status', badge.obtained ? 'badge-card__status--on' : 'badge-card__status--off']">
            {{ badge.obtained ? 'Obtida' : 'Não obtida' }}
          </p>
          <div class="badge-card__actions">
            <button type="button" class="badge-card__btn" @click="$emit('grant', badge.id)">Conceder</button>
            <button type="button" class="badge-card__btn badge-card__btn--secondary" @click="$emit('revoke', badge.id)">
              Remover
            </button>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { BadgeId } from '../../game/progress/badges';

defineProps<{
  badges: { id: BadgeId; name: string; obtained: boolean }[];
}>();

defineEmits<{
  (e: 'back'): void;
  (e: 'grant', badgeId: BadgeId): void;
  (e: 'revoke', badgeId: BadgeId): void;
}>();
</script>

<style scoped>
.badges {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.badges__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.badges__eyebrow {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  font-size: 0.78rem;
}

.badges__title {
  margin: 0.15rem 0 0;
}

.badges__close {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  padding: 0.5rem 0.9rem;
  border-radius: 0.65rem;
  cursor: pointer;
}

.badges__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 0.9rem;
}

.badge-card {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.75rem;
  align-items: center;
  padding: 0.85rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.85rem;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.badge-card__icon {
  width: 48px;
  height: 48px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-size: 1.2rem;
  font-weight: 700;
  border: 2px solid #cbd5e1;
  color: #334155;
  background: #e2e8f0;
}

.badge-card__icon--on {
  border-color: #f59e0b;
  background: #fef9c3;
  color: #b45309;
}

.badge-card__icon--off {
  opacity: 0.5;
}

.badge-card__body {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.badge-card__title {
  margin: 0;
  font-size: 1.05rem;
}

.badge-card__status {
  margin: 0;
  font-size: 0.9rem;
}

.badge-card__status--on {
  color: #15803d;
}

.badge-card__status--off {
  color: #b91c1c;
}

.badge-card__actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.25rem;
}

.badge-card__btn {
  border: 1px solid #2563eb;
  background: #2563eb;
  color: #ffffff;
  padding: 0.45rem 0.85rem;
  border-radius: 0.6rem;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.9rem;
}

.badge-card__btn--secondary {
  border-color: #cbd5e1;
  background: #e2e8f0;
  color: #0f172a;
}
</style>
