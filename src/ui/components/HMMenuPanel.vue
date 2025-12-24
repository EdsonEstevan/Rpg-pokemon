<template>
  <div class="hm-menu">
    <header class="hm-menu__header">
      <div>
        <p class="hm-menu__eyebrow">Movimentos de Campo</p>
        <h2 class="hm-menu__title">HMs</h2>
      </div>
      <button type="button" class="hm-menu__close" @click="$emit('back')">Voltar</button>
    </header>

    <div class="hm-grid">
      <article v-for="hm in hms" :key="hm.id" class="hm-card">
        <div class="hm-card__content">
          <h3 class="hm-card__title">{{ hm.label }}</h3>
          <p :class="['hm-card__status', hm.ok ? 'hm-card__status--ok' : 'hm-card__status--fail']">
            {{ hm.ok ? 'Pronto para usar' : hm.displayReason ?? 'Sem Pokémon com o golpe' }}
          </p>
        </div>
        <button type="button" class="hm-card__action" :disabled="!hm.ok" @click="$emit('use', hm.id)">
          Usar {{ hm.label }}
        </button>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { HMId } from '../../game/progress/hms';

defineProps<{
  hms: { id: HMId; label: string; ok: boolean; displayReason?: string }[];
}>();

defineEmits<{
  (e: 'back'): void;
  (e: 'use', hmId: HMId): void;
}>();
</script>

<style scoped>
.hm-menu {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.hm-menu__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.hm-menu__eyebrow {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  font-size: 0.78rem;
}

.hm-menu__title {
  margin: 0.15rem 0 0;
}

.hm-menu__close {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  padding: 0.5rem 0.9rem;
  border-radius: 0.65rem;
  cursor: pointer;
}

.hm-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0.75rem;
}

.hm-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.85rem;
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  background: linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%);
}

.hm-card__content {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.hm-card__title {
  margin: 0;
  font-size: 1.05rem;
}

.hm-card__status {
  margin: 0;
  font-size: 0.9rem;
  color: #475569;
}

.hm-card__status--ok {
  color: #15803d;
}

.hm-card__status--fail {
  color: #b91c1c;
}

.hm-card__action {
  align-self: flex-start;
  padding: 0.55rem 1rem;
  border-radius: 0.65rem;
  border: 1px solid #2563eb;
  background: #2563eb;
  color: #ffffff;
  cursor: pointer;
  font-weight: 600;
  transition: transform 120ms ease, box-shadow 120ms ease, opacity 120ms ease;
}

.hm-card__action:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  border-color: #cbd5e1;
  background: #e2e8f0;
  color: #475569;
}

.hm-card__action:not(:disabled):hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(37, 99, 235, 0.35);
}
</style>
