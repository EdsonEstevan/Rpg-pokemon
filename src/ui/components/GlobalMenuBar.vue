<template>
  <div class="global-menu" role="navigation" aria-label="Menu global">
    <button
      type="button"
      class="global-menu__button"
      aria-label="Abrir menu"
      title="Menu"
      @click="$emit('openMenu')"
    >
      ☰
    </button>
  </div>
</template>

<script setup lang="ts">
defineEmits<{ (e: 'openMenu'): void }>();
</script>

<style scoped>
.global-menu {
  position: fixed;
  top: 1rem;
  left: 1rem;
  z-index: 40;
}

.global-menu__button {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #0f172a;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
  transition: transform 120ms ease, box-shadow 120ms ease, background 120ms ease;
  display: grid;
  place-items: center;
}

.global-menu__button:hover {
  background: #f8fafc;
  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.14);
}

.global-menu__button:active {
  transform: translateY(1px);
}
</style>
