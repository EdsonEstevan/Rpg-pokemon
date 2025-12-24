<template>
  <ul class="choice-list">
    <li v-for="(choice, index) in choices" :key="choice.id">
      <button
        type="button"
        class="choice-list__button"
        :disabled="disabled || choice.disabled"
        @click="emitSelect(index)"
      >
        {{ choice.label }}
      </button>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { StoryChoice } from '../../game/types/story';

const props = withDefaults(
  defineProps<{
    choices: StoryChoice[];
    disabled?: boolean;
  }>(),
  {
    disabled: false,
  },
);

const emit = defineEmits<{
  select: [index: number];
}>();

const emitSelect = (index: number) => {
  if (props.disabled) {
    return;
  }

  emit('select', index);
};
</script>

<style scoped>
.choice-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.choice-list__button {
  width: 100%;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid #cccccc;
  background-color: #f4f4f4;
  cursor: pointer;
}

.choice-list__button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
