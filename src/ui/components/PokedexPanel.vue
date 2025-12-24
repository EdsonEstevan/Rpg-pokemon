<template>
  <div class="pokedex">
    <header class="pokedex__header">
      <div>
        <p class="pokedex__label">Pokédex</p>
        <h2 class="pokedex__title">Registros</h2>
      </div>
      <button type="button" class="pokedex__back" @click="$emit('back')">Voltar</button>
    </header>

    <div class="pokedex__list">
      <div
        v-for="entry in entries"
        :key="entry.id"
        class="pokedex__entry"
        :class="{ 'is-seen': entry.seen, 'is-caught': entry.caught }"
      >
        <div class="pokedex__entry-id">#{{ entry.id }}</div>
        <div class="pokedex__entry-name">{{ entry.name }}</div>
        <div class="pokedex__entry-status">
          <span v-if="entry.caught">Caught</span>
          <span v-else-if="entry.seen">Seen</span>
          <span v-else>---</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { PokemonSpecies } from '../../game/types/pokemon';
import type { GameState } from '../../game/engine/gameState';

interface Props {
  pokedex: GameState['pokedex'];
  species: PokemonSpecies[];
}

const props = defineProps<Props>();

const entries = computed(() =>
  props.species.map((s) => ({
    id: s.id,
    name: s.name,
    seen: Boolean(props.pokedex.seen[s.id]),
    caught: Boolean(props.pokedex.caught[s.id]),
  })),
);
</script>

<style scoped>
.pokedex {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.pokedex__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pokedex__label {
  margin: 0;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
}

.pokedex__title {
  margin: 0;
}

.pokedex__back {
  border: none;
  background: #e0f2fe;
  color: #0369a1;
  padding: 0.5rem 1rem;
  border-radius: 999px;
  cursor: pointer;
  font-weight: 600;
}

.pokedex__list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-height: 420px;
  overflow-y: auto;
}

.pokedex__entry {
  display: grid;
  grid-template-columns: 60px 1fr 90px;
  gap: 0.75rem;
  align-items: center;
  padding: 0.75rem 1rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  background: #f8fafc;
  color: #475569;
}

.pokedex__entry-id {
  font-weight: 700;
}

.pokedex__entry-name {
  font-weight: 600;
  color: #0f172a;
}

.pokedex__entry-status {
  justify-self: end;
}

.pokedex__entry.is-seen {
  border-color: #bfdbfe;
}

.pokedex__entry.is-caught {
  border-color: #86efac;
  background: #f0fdf4;
}
</style>
