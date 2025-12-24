<template>
  <section class="moves">
    <header class="moves__header">
      <div>
        <p class="moves__label">Moves</p>
        <h3 class="moves__title">{{ pokemon?.speciesName ?? '—' }} — Moves</h3>
        <p class="moves__subtitle">Lv. {{ pokemon?.level ?? '—' }}</p>
      </div>
      <button type="button" class="button button--ghost" @click="$emit('back')">Voltar</button>
    </header>

    <div class="moves__list" v-if="moveList.length">
      <article
        v-for="move in moveList"
        :key="move.id"
        class="move-card"
        role="button"
        @click="$emit('open-details', move.index)"
      >
        <div class="move-card__left">
          <h4 class="move-card__name">{{ move.name }}</h4>
          <div class="move-card__meta">
            <span class="pill pill--type">{{ move.type }}</span>
            <span class="pill pill--category">{{ move.categoryLabel }}</span>
          </div>
        </div>
        <div class="move-card__right">
          <p class="move-card__pp">PP {{ move.currentPp }} / {{ move.maxPp }}</p>
        </div>
      </article>
    </div>
    <p v-else class="moves__empty">Nenhum move aprendido.</p>

    <MoveDetailsModal
      v-if="detailsOpen && selectedMove"
      :move-slot="selectedMove.slot"
      :move-def="selectedMove.def"
      :category-label="selectedMove.categoryLabel"
      @close="$emit('close-details')"
    />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { PartyPokemon, MoveSlot, TypeName } from '@/game/types/pokemon';
import { getMove } from '@/data/firered/dexDB';
import MoveDetailsModal from '@/ui/components/MoveDetailsModal.vue';

const props = defineProps<{
  pokemon: PartyPokemon | null;
  selectedMoveIndex: number | null;
  detailsOpen: boolean;
}>();

defineEmits<{
  (e: 'back'): void;
  (e: 'open-details', index: number): void;
  (e: 'close-details'): void;
}>();

const physicalTypes = new Set<TypeName>(['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel']);
const specialTypes = new Set<TypeName>(['fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark']);

const getGen3Category = (type: TypeName | undefined, power?: number | null): 'Físico' | 'Especial' | 'Status' => {
  if (!power || power <= 0) return 'Status';
  if (type && specialTypes.has(type)) return 'Especial';
  return 'Físico';
};

const moveList = computed(() => {
  if (!props.pokemon) return [] as Array<{
    id: string;
    index: number;
    name: string;
    type: string;
    categoryLabel: string;
    currentPp: number;
    maxPp: number;
  }>;

  return props.pokemon.moves.map((slot, index) => {
    const move = getMove(slot.id) ?? null;
    const categoryLabel = getGen3Category(move?.type as TypeName | undefined, move?.power ?? null);
    return {
      id: slot.id,
      index,
      name: move?.name ?? slot.id,
      type: move?.type ?? '—',
      categoryLabel,
      currentPp: slot.currentPp,
      maxPp: slot.maxPp,
    };
  });
});

const selectedMove = computed(() => {
  if (!props.pokemon || props.selectedMoveIndex === null) return null as
    | null
    | {
        slot: MoveSlot;
        def: ReturnType<typeof getMove> | null;
        categoryLabel: string;
      };

  const slot = props.pokemon.moves[props.selectedMoveIndex];
  if (!slot) return null;
  const def = (getMove(slot.id) ?? null) as ReturnType<typeof getMove> | null;
  const categoryLabel = getGen3Category(def?.type as TypeName | undefined, def?.power ?? null);
  return { slot, def: (def as unknown as import('@/game/types/pokemon').MoveData | null), categoryLabel };
});
</script>

<style scoped>
.moves {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.moves__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.moves__label {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  font-size: 0.8rem;
}

.moves__title {
  margin: 0.1rem 0 0.1rem;
}

.moves__subtitle {
  margin: 0;
  color: #475569;
  font-weight: 600;
}

.moves__list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.move-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  padding: 0.75rem 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f8fafc;
  cursor: pointer;
}

.move-card__name {
  margin: 0;
}

.move-card__pp {
  margin: 0.15rem 0 0;
  color: #475569;
  font-weight: 700;
}

.move-card__meta {
  display: flex;
  gap: 0.35rem;
  margin-top: 0.3rem;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 700;
}

.pill--type {
  background: #e0f2fe;
  color: #0ea5e9;
}

.pill--category {
  background: #ede9fe;
  color: #7c3aed;
}

.moves__empty {
  margin: 0;
  color: #475569;
}

.button {
  padding: 0.6rem 1.1rem;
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
