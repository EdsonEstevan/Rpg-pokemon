<template>
  <section class="party-panel">
    <header class="party-panel__header">
      <h3>Seu Time</h3>
    </header>
    <ul class="party-panel__list">
      <li v-for="member in party" :key="member.id" class="party-panel__item">
        <div class="party-panel__info">
          <div class="party-panel__row">
            <p class="party-panel__name">{{ member.speciesName }}</p>
            <span class="party-panel__level">Lv. {{ member.level }}</span>
          </div>
          <StatusBadges :status="member.status" :volatiles="undefined" />
        </div>
        <p class="party-panel__hp">HP {{ member.currentHp }} / {{ member.maxHp }}</p>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import type { PartyPokemon } from '../../game/types/pokemon';
import StatusBadges from './StatusBadges.vue';

defineProps<{ party: PartyPokemon[] }>();
</script>

<style scoped>
.party-panel {
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  padding: 1rem 1.25rem;
  background: #f8fafc;
}

.party-panel__header {
  margin-bottom: 0.75rem;
}

.party-panel__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.party-panel__item {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.party-panel__info {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.party-panel__row {
  display: flex;
  gap: 0.5rem;
  align-items: baseline;
}

.party-panel__name {
  margin: 0;
  font-weight: 600;
}

.party-panel__level {
  font-size: 0.85rem;
  color: #475569;
}

.party-panel__hp {
  margin: 0;
  font-size: 0.85rem;
  color: #0f172a;
}
</style>
