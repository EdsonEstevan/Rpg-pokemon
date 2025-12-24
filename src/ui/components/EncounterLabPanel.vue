<template>
  <section class="panel panel--encounter">
    <header class="panel__header">
      <div>
        <p class="panel__eyebrow">Ferramenta de teste</p>
        <h2>Encounter Lab</h2>
      </div>
      <button type="button" class="panel__close" @click="$emit('back')">Voltar</button>
    </header>

    <label class="field">
      <span>Zona</span>
      <select :value="selectedZoneId" @change="onZoneChange($event)">
        <option v-for="zone in zones" :key="zone.id" :value="zone.id">{{ zone.name }}</option>
      </select>
    </label>

    <div class="actions">
      <button type="button" class="button" @click="start('grass')">Grama</button>
      <button type="button" class="button" @click="start('cave')">Caverna</button>
      <button type="button" class="button" @click="start('water')">Água</button>
      <button type="button" class="button button--secondary" @click="start('fish_old')">
        Pesca Old
      </button>
      <button type="button" class="button button--secondary" @click="start('fish_good')">
        Pesca Good
      </button>
      <button type="button" class="button button--secondary" @click="start('fish_super')">
        Pesca Super
      </button>
    </div>
    <p class="helper">Resultado aparece no log/batalha. Conteúdo temporário para QA.</p>
  </section>
</template>

<script setup lang="ts">
import type { EncounterMethod, EncounterZone } from '../../game/encounters/types';

const props = defineProps<{
  zones: EncounterZone[];
  selectedZoneId: string;
}>();

const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'selectZone', zoneId: string): void;
  (e: 'start', method: EncounterMethod): void;
}>();

const onZoneChange = (event: Event) => {
  const target = event.target as HTMLSelectElement;
  emit('selectZone', target.value);
};

const start = (method: EncounterMethod) => {
  emit('start', method);
};
</script>

<style scoped>
.panel--encounter {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.panel__eyebrow {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
  font-size: 0.8rem;
}

.panel__close {
  border: 1px solid #cbd5e1;
  background: transparent;
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem;
  color: #0f172a;
  cursor: pointer;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field select {
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.6rem 0.75rem;
}

.actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 0.6rem;
}

.button {
  padding: 0.65rem 0.75rem;
  border: none;
  border-radius: 0.65rem;
  background: #22c55e;
  color: #0f172a;
  font-weight: 700;
  cursor: pointer;
}

.button--secondary {
  background: #38bdf8;
}

.helper {
  margin: 0;
  color: #475569;
  font-size: 0.9rem;
}
</style>
