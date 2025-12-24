<template>
  <section class="options">
    <header class="options__header">
      <h2>Options</h2>
      <button type="button" class="btn" @click="$emit('back')">Voltar</button>
    </header>

    <div class="options__group">
      <label class="options__label" for="text-speed">Text Speed</label>
      <select id="text-speed" :value="options.textSpeed" @change="onTextSpeedChange">
        <option value="slow">Slow</option>
        <option value="mid">Mid</option>
        <option value="fast">Fast</option>
      </select>
    </div>

    <div class="options__group options__toggle">
      <label>Auto-Save</label>
      <input type="checkbox" :checked="options.autoSave" @change="onAutoSaveChange" />
    </div>

    <div class="options__group options__toggle">
      <label>Confirm Actions</label>
      <input type="checkbox" :checked="options.confirmActions" @change="onConfirmChange" />
    </div>
  </section>
</template>

<script setup lang="ts">
import type { OptionsState, TextSpeed } from '@/game/persistence/options';

defineProps<{
  options: OptionsState;
}>();

const emit = defineEmits<{
  (e: 'text-speed', value: TextSpeed): void;
  (e: 'auto-save', value: boolean): void;
  (e: 'confirm-actions', value: boolean): void;
  (e: 'back'): void;
}>();

const onTextSpeedChange = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value as TextSpeed;
  emit('text-speed', value);
};

const onAutoSaveChange = (event: Event) => {
  emit('auto-save', (event.target as HTMLInputElement).checked);
};

const onConfirmChange = (event: Event) => {
  emit('confirm-actions', (event.target as HTMLInputElement).checked);
};
</script>

<style scoped>
.options {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.options__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.options__group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.options__label {
  font-weight: 700;
}

select,
input[type='checkbox'] {
  padding: 0.55rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #d1d5db;
}

.options__toggle {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.btn {
  padding: 0.55rem 1rem;
  border-radius: 0.65rem;
  border: 1px solid #d1d5db;
  background: #f8fafc;
  cursor: pointer;
}
</style>
