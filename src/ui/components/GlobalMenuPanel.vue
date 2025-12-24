<template>
  <div class="menu-overlay" @click.self="$emit('close')">
    <aside class="menu-drawer" role="dialog" aria-modal="true" aria-label="Menu global">
      <header class="menu-header">
        <h2>Menu</h2>
        <button type="button" class="menu-close" aria-label="Fechar" @click="$emit('close')">✕</button>
      </header>
      <nav>
        <ul class="menu-list">
          <li v-for="(option, idx) in options" :key="option.id">
            <button
              type="button"
              class="menu-item"
              :class="{ 'menu-item--dev': option.dev }"
              :ref="idx === 0 ? setFirst : undefined"
              @click="$emit('select', option.id)"
            >
              <span class="menu-item__label">{{ option.label }}</span>
              <small v-if="option.hint" class="menu-item__hint">{{ option.hint }}</small>
            </button>
          </li>
        </ul>
      </nav>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, type ComponentPublicInstance } from 'vue';

type MenuOption = {
  id:
    | 'pokedex'
    | 'party'
    | 'bag'
    | 'machines'
    | 'save'
    | 'badges'
    | 'keyItems'
    | 'hms'
    | 'encounterLab'
    | 'progressLab'
    | 'close';
  label: string;
  hint?: string;
  dev?: boolean;
};

const options: readonly MenuOption[] = [
  { id: 'pokedex', label: 'Pokédex' },
  { id: 'party', label: 'Party' },
  { id: 'bag', label: 'Bag' },
  { id: 'machines', label: 'TM/HM' },
  { id: 'save', label: 'Save' },
  { id: 'badges', label: 'Badges' },
  { id: 'keyItems', label: 'Key Items' },
  { id: 'hms', label: 'HMs' },
  { id: 'encounterLab', label: '[DEV] Encounter Lab', dev: true },
  { id: 'progressLab', label: '[DEV] Progress Lab', dev: true },
  { id: 'close', label: 'Fechar' },
];

const emit = defineEmits<{
  (e: 'select', id: (typeof options)[number]['id']): void;
  (e: 'close'): void;
}>();

let firstButton: HTMLElement | null = null;
const setFirst = (el: Element | ComponentPublicInstance | null) => {
  firstButton = (el as HTMLElement) ?? null;
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    emit('close');
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeydown, { passive: false });
  firstButton?.focus();
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style scoped>
.menu-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: stretch;
  justify-content: flex-start;
  z-index: 50;
}

.menu-drawer {
  width: 280px;
  max-width: 80vw;
  background: #ffffff;
  border-right: 1px solid #e2e8f0;
  box-shadow: 0 20px 60px rgba(15, 23, 42, 0.18);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.menu-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.menu-close {
  border: 1px solid #e2e8f0;
  background: #ffffff;
  border-radius: 8px;
  width: 36px;
  height: 36px;
  cursor: pointer;
}

.menu-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.menu-item {
  width: 100%;
  text-align: left;
  padding: 0.65rem 0.75rem;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #0f172a;
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease, transform 120ms ease;
}

.menu-item:hover,
.menu-item:focus-visible {
  background: #f8fafc;
  border-color: #cbd5e1;
  transform: translateX(1px);
  outline: none;
}

.menu-item__label {
  display: block;
  font-weight: 700;
}

.menu-item__hint {
  color: #475569;
  font-size: 0.85rem;
}

.menu-item--dev .menu-item__label {
  color: #475569;
  font-size: 0.95rem;
}
</style>
