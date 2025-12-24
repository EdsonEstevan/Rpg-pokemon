<template>
  <nav class="game-menu">
    <button type="button" class="game-menu__button" @click="$emit('openMenu')">Menu</button>
  </nav>
</template>

<script setup lang="ts">
defineEmits<{ (e: 'openMenu'): void }>();
</script>

<style scoped>
.game-menu {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 0.75rem;
}

.game-menu__button {
  padding: 0.55rem 1.2rem;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #0ea5e9;
  color: #f8fafc;
  font-weight: 700;
  cursor: pointer;
  transition: background 120ms ease, transform 120ms ease;
  box-shadow: 0 8px 20px rgba(14, 165, 233, 0.2);
}

.game-menu__button:hover {
  background: #0284c7;
}

.game-menu__button:active {
  transform: translateY(1px);
}
</style>
