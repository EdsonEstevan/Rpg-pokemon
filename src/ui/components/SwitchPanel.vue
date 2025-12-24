<template>
  <div class="switch">
    <header class="switch__header">
      <div>
        <p class="switch__label">Escolher Pokémon</p>
        <h2 class="switch__title">Selecione quem vai entrar</h2>
      </div>
      <span v-if="forced" class="switch__tag">Obrigatório</span>
    </header>

    <ul class="switch__list">
      <li v-for="(member, index) in party" :key="member.id" class="switch__item">
        <div>
          <p class="switch__name">
            {{ member.speciesName }} <small>Lv. {{ member.level }}</small>
          </p>
          <p class="switch__hp">HP {{ member.currentHp }} / {{ member.maxHp }}</p>
        </div>
        <button
          type="button"
          class="switch__button"
          :disabled="index === activeIndex || member.currentHp <= 0"
          @click="$emit('select', index)"
        >
          {{ member.currentHp > 0 ? 'Enviar' : 'Desmaiado' }}
        </button>
      </li>
    </ul>

    <footer class="switch__actions">
      <button
        type="button"
        class="switch__button switch__button--ghost"
        :disabled="forced"
        @click="$emit('back')"
      >
        Voltar
      </button>
    </footer>
  </div>
</template>

<script setup lang="ts">
import type { PartyPokemon } from '../../game/types/pokemon';

defineProps<{
  party: PartyPokemon[];
  activeIndex: number;
  forced: boolean;
}>();

defineEmits<{ select: [index: number]; back: [] }>();
</script>

<style scoped>
.switch {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.switch__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.switch__label {
  margin: 0;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
}

.switch__title {
  margin: 0;
}

.switch__tag {
  padding: 0.35rem 0.75rem;
  border-radius: 999px;
  background: #fee2e2;
  color: #b91c1c;
  font-weight: 700;
}

.switch__list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.switch__item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-radius: 0.75rem;
  background: rgba(15, 23, 42, 0.5);
  border: 1px solid rgba(148, 163, 184, 0.2);
}

.switch__name {
  margin: 0;
  font-weight: 600;
}

.switch__name small {
  color: #94a3b8;
  margin-left: 0.35rem;
}

.switch__hp {
  margin: 0.15rem 0 0;
  color: #cbd5e1;
}

.switch__button {
  padding: 0.65rem 1rem;
  border-radius: 0.75rem;
  border: none;
  background: #38bdf8;
  color: #0f172a;
  font-weight: 700;
  cursor: pointer;
}

.switch__button:disabled {
  background: #1f2937;
  color: #9ca3af;
  cursor: not-allowed;
}

.switch__actions {
  display: flex;
  justify-content: flex-end;
}

.switch__button--ghost {
  background: transparent;
  color: #e2e8f0;
  border: 1px solid rgba(148, 163, 184, 0.3);
}
</style>
