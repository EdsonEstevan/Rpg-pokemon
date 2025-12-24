<template>
  <div class="journal">
    <header class="journal__header">
      <h2>Journal</h2>
      <button type="button" class="journal__back" @click="$emit('back')">Voltar</button>
    </header>

    <section class="journal__section">
      <h3>Ativas</h3>
      <ul class="journal__list" v-if="activeList.length">
        <li v-for="quest in activeList" :key="quest.id" class="journal__item">
          <div class="journal__title">{{ quest.name }}</div>
          <p class="journal__desc">{{ quest.description }}</p>
        </li>
      </ul>
      <p v-else class="journal__empty">Nenhuma missão ativa.</p>
    </section>

    <section class="journal__section">
      <h3>Concluídas</h3>
      <ul class="journal__list" v-if="completedList.length">
        <li v-for="quest in completedList" :key="quest.id" class="journal__item journal__item--done">
          <div class="journal__title">{{ quest.name }}</div>
          <p class="journal__desc">{{ quest.description }}</p>
        </li>
      </ul>
      <p v-else class="journal__empty">Nenhuma missão concluída.</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { QuestDef, QuestState } from '@/game/types/quest';

defineEmits<{ (e: 'back'): void }>();

const props = defineProps<{
  questsActive: Record<string, QuestState>;
  questsCompleted: Record<string, boolean>;
  questDefs: Record<string, QuestDef>;
}>();

const activeList = computed(() =>
  Object.values(props.questsActive)
    .map((q) => props.questDefs[q.id])
    .filter((q): q is QuestDef => Boolean(q)),
);

const completedList = computed(() =>
  Object.keys(props.questsCompleted)
    .filter((id) => props.questsCompleted[id])
    .map((id) => props.questDefs[id])
    .filter((q): q is QuestDef => Boolean(q)),
);
</script>

<style scoped>
.journal {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.journal__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.journal__back {
  padding: 0.4rem 0.9rem;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  background: #f3f4f6;
  cursor: pointer;
}

.journal__section {
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 0.75rem;
  background: #fafafa;
}

.journal__list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.journal__item {
  padding: 0.5rem 0.25rem;
  border-bottom: 1px solid #e5e7eb;
}

.journal__item:last-child {
  border-bottom: none;
}

.journal__item--done {
  opacity: 0.75;
}

.journal__title {
  font-weight: 700;
}

.journal__desc {
  margin: 0.25rem 0 0;
  color: #4b5563;
}

.journal__empty {
  margin: 0;
  color: #6b7280;
}
</style>
