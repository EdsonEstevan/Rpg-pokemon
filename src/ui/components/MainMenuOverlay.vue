<template>
  <div class="menu-overlay">
    <div class="menu-panel">
      <header class="menu-header">
        <h2>Menu Principal</h2>
        <button type="button" class="menu-close" @click="$emit('close')">✕</button>
      </header>

      <ul class="menu-list">
        <li v-for="option in options" :key="option.id">
          <button type="button" class="menu-item" @click="$emit('select', option.id)">
            <span class="menu-item__label">{{ option.label }}</span>
            <small class="menu-item__hint">{{ option.hint }}</small>
          </button>
        </li>
      </ul>

      <footer class="menu-footer">
        <button type="button" class="menu-secondary" @click="$emit('close')">Voltar</button>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
const options = [
  { id: 'party', label: 'Party', hint: 'Ver e organizar seus Pokémon' },
  { id: 'bag', label: 'Bag', hint: 'Usar itens da mochila' },
  { id: 'machines', label: 'TM/HM', hint: 'Ensinar TMs e HMs' },
  { id: 'pokedex', label: 'Pokédex', hint: 'Consultar registros' },
  { id: 'journal', label: 'Journal', hint: 'Ver missões e progresso' },
  { id: 'save', label: 'Save', hint: 'Salvar progresso (placeholder)' },
  { id: 'options', label: 'Options', hint: 'Configurações (placeholder)' },
  { id: 'badges', label: 'Badges', hint: 'Ver insígnias' },
  { id: 'keyItems', label: 'Key Items', hint: 'Itens-chave persistentes' },
  { id: 'hms', label: 'HMs', hint: 'Usar movimentos de campo' },
  { id: 'progressLab', label: '[DEV] Progress Lab', hint: 'Debug: badges/key items/HMs' },
  { id: 'encounterLab', label: '[DEV] Encounter Lab', hint: 'Testar encontros (dev)' },
  { id: 'close', label: 'Fechar', hint: 'Voltar à história' },
] as const;

defineEmits<{
  (e: 'select', id: (typeof options)[number]['id']): void;
  (e: 'close'): void;
}>();
</script>

<style scoped>
.menu-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  z-index: 20;
}

.menu-panel {
  width: min(520px, 100%);
  background: #0b1220;
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 1rem;
  padding: 1.25rem;
  color: #e2e8f0;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
}

.menu-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.menu-close {
  border: none;
  background: transparent;
  color: #cbd5e1;
  font-size: 1.1rem;
  cursor: pointer;
}

.menu-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0.75rem;
}

.menu-item {
  width: 100%;
  text-align: left;
  padding: 0.85rem 1rem;
  border-radius: 0.75rem;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(148, 163, 184, 0.2);
  color: inherit;
  cursor: pointer;
  transition: transform 120ms ease, background 120ms ease, border-color 120ms ease;
}

.menu-item:hover {
  transform: translateY(-1px);
  background: rgba(14, 165, 233, 0.08);
  border-color: rgba(14, 165, 233, 0.35);
}

.menu-item__label {
  display: block;
  font-weight: 700;
}

.menu-item__hint {
  color: #94a3b8;
}

.menu-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 1rem;
}

.menu-secondary {
  padding: 0.65rem 1.2rem;
  border-radius: 0.65rem;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: transparent;
  color: #e2e8f0;
  cursor: pointer;
}
</style>
