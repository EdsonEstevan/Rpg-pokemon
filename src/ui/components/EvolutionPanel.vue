<template>
  <section class="evolution-panel">
    <p class="evolution-panel__text">Seu {{ fromName }} está evoluindo para {{ toName }}!</p>
    <div class="evolution-panel__actions">
      <button type="button" class="evolution-button" @click="$emit('confirm')">Evoluir</button>
      <button type="button" class="evolution-button evolution-button--ghost" @click="$emit('cancel')">
        Cancelar
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{ fromName: string; toName: string }>();

defineEmits<{ confirm: []; cancel: [] }>();
</script>

<style scoped>
.evolution-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  border-radius: 1rem;
  background: linear-gradient(135deg, #0ea5e9, #6366f1);
  color: #0b1224;
  box-shadow: 0 10px 30px rgba(14, 165, 233, 0.25);
}

.evolution-panel__text {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
}

.evolution-panel__actions {
  display: flex;
  gap: 0.75rem;
}

.evolution-button {
  padding: 0.75rem 1rem;
  border: none;
  border-radius: 0.75rem;
  background: #f8fafc;
  color: #0b1224;
  font-weight: 700;
  cursor: pointer;
}

.evolution-button--ghost {
  background: transparent;
  color: #f8fafc;
  border: 2px solid rgba(255, 255, 255, 0.6);
}
</style>
