<template>
  <section class="summary">
    <header class="summary__header">
      <div>
        <p class="summary__label">Pokémon</p>
        <h3 class="summary__title">
          {{ displayName }}
          <span class="summary__level">Lv. {{ pokemon?.level ?? '—' }}</span>
          <span v-if="genderLabel" class="summary__gender">{{ genderLabel }}</span>
        </h3>
        <p class="summary__subtitle">{{ pokemon?.speciesName ?? '—' }}</p>
      </div>
      <div class="summary__hp">
        <div class="summary__hp-row">
          <span class="summary__hp-label">HP</span>
          <span class="summary__hp-value">{{ pokemon?.currentHp ?? 0 }} / {{ pokemon?.maxHp ?? 0 }}</span>
        </div>
        <div class="summary__hp-bar">
          <div class="summary__hp-fill" :style="{ width: hpPercent + '%' }" />
        </div>
      </div>
    </header>

    <div class="summary__grid">
      <div class="summary__card">
        <p class="summary__meta"><strong>Ability:</strong> {{ abilityLabel }}</p>
        <p class="summary__meta"><strong>Nature:</strong> {{ natureLabel }}</p>
        <p class="summary__meta summary__condition">
          <strong>Condição:</strong>
          <template v-if="conditionBadges.length">
            <StatusBadges :status="pokemon?.status ?? 'none'" />
          </template>
          <span v-else>Normal</span>
        </p>
      </div>
      <div class="summary__card">
        <h4>IVs</h4>
        <dl class="summary__list">
          <div v-for="iv in ivList" :key="iv.label" class="summary__row">
            <dt>{{ iv.label }}</dt>
            <dd>{{ iv.value }}</dd>
          </div>
        </dl>
      </div>
      <div class="summary__card">
        <h4>Stats</h4>
        <dl class="summary__list">
          <div v-for="stat in statList" :key="stat.label" class="summary__row">
            <dt>{{ stat.label }}</dt>
            <dd>{{ stat.value }}</dd>
          </div>
        </dl>
      </div>
    </div>

    <footer class="summary__actions">
      <button type="button" class="button" :disabled="!pokemon" @click="$emit('view-moves')">Ver Moves</button>
      <button type="button" class="button button--ghost" disabled>Usar Item (em breve)</button>
      <button type="button" class="button button--ghost" @click="$emit('back')">Voltar</button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { calcStatsGen3, getNatureName } from '@/game/core/statsGen3';
import { getSpecies } from '@/data/firered/dexDB';
import type { PartyPokemon, StatSpread } from '@/game/types/pokemon';
import StatusBadges from '@/ui/components/StatusBadges.vue';
import { getPokemonBadges } from '@/game/ui/statusBadges';

const props = defineProps<{ pokemon: PartyPokemon | null }>();

const displayName = computed(() => props.pokemon?.speciesName ?? '—');

const genderLabel = computed(() => {
  const gender = props.pokemon?.gender;
  if (!gender) return '';
  if (gender === 'm') return 'M';
  if (gender === 'f') return 'F';
  return '—';
});

const hpPercent = computed(() => {
  if (!props.pokemon || !props.pokemon.maxHp) return 0;
  return Math.max(0, Math.min(100, Math.round((props.pokemon.currentHp / props.pokemon.maxHp) * 100)));
});

const abilityLabel = computed(() => {
  const id = props.pokemon?.abilityId;
  if (!id) return '—';
  return id
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
});

const natureLabel = computed(() => (props.pokemon ? getNatureName(props.pokemon.natureId) : '—'));

const conditionBadges = computed(() => getPokemonBadges({ status: props.pokemon?.status ?? 'none' }));

const safeSpread = (spread?: StatSpread): StatSpread =>
  spread ?? { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

const ivList = computed(() => {
  const ivs = safeSpread(props.pokemon?.ivs);
  return [
    { label: 'HP', value: ivs.hp },
    { label: 'Atk', value: ivs.atk },
    { label: 'Def', value: ivs.def },
    { label: 'SpA', value: ivs.spa },
    { label: 'SpD', value: ivs.spd },
    { label: 'Spe', value: ivs.spe },
  ];
});

const statList = computed(() => {
  const mon = props.pokemon;
  if (!mon) {
    return [] as { label: string; value: number }[];
  }

  const species = getSpecies(mon.speciesId);
  if (!species) {
    return [] as { label: string; value: number }[];
  }

  const ivs = safeSpread(mon.ivs);
  const evs = safeSpread(mon.evs);
  const stats = calcStatsGen3(species.baseStats, mon.level, ivs, evs, mon.natureId);

  return [
    { label: 'HP', value: stats.hp },
    { label: 'Atk', value: stats.attack },
    { label: 'Def', value: stats.defense },
    { label: 'SpA', value: stats.specialAttack },
    { label: 'SpD', value: stats.specialDefense },
    { label: 'Spe', value: stats.speed },
  ];
});
</script>

<style scoped>
.summary {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.summary__header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
}

.summary__label {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  font-size: 0.8rem;
}

.summary__title {
  margin: 0.1rem 0;
  display: flex;
  gap: 0.5rem;
  align-items: baseline;
}

.summary__level,
.summary__gender {
  font-size: 0.95rem;
  color: #475569;
}

.summary__subtitle {
  margin: 0;
  color: #475569;
}

.summary__hp {
  min-width: 180px;
  align-self: center;
}

.summary__hp-row {
  display: flex;
  justify-content: space-between;
  font-weight: 700;
  color: #0f172a;
}

.summary__hp-bar {
  height: 10px;
  background: #e2e8f0;
  border-radius: 999px;
  overflow: hidden;
  margin-top: 0.35rem;
}

.summary__hp-fill {
  height: 100%;
  background: linear-gradient(90deg, #22c55e, #16a34a);
  transition: width 0.2s ease;
}

.summary__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.summary__card {
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  padding: 0.75rem 1rem;
  background: #f8fafc;
}

.summary__meta {
  margin: 0 0 0.35rem;
  color: #0f172a;
}

.summary__list {
  margin: 0;
  padding: 0;
}

.summary__row {
  display: flex;
  justify-content: space-between;
  padding: 0.25rem 0;
  border-bottom: 1px dashed #e2e8f0;
}

.summary__row:last-child {
  border-bottom: none;
}

.summary__actions {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.button {
  padding: 0.75rem 1.25rem;
  border: none;
  border-radius: 0.65rem;
  background: #2563eb;
  color: #fff;
  font-weight: 700;
  cursor: pointer;
}

.button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.button--ghost {
  background: #e2e8f0;
  color: #0f172a;
}
</style>
