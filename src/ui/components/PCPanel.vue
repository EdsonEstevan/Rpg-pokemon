<template>
  <section class="pc-panel">
    <header class="pc-panel__header">
      <div>
        <p class="pc-panel__label">Pokémon Center PC</p>
        <h2 class="pc-panel__title">Organizar Pokémon</h2>
      </div>
      <button type="button" class="pc-panel__back" @click="$emit('back')">Voltar</button>
    </header>

    <div class="pc-panel__columns">
      <article class="pc-panel__column">
        <h3>Party</h3>
        <ul class="pc-list">
          <li v-for="(member, index) in party" :key="member.id" class="pc-list__item">
            <div>
              <p class="pc-list__name">{{ member.speciesName }} <span>Lv. {{ member.level }}</span></p>
              <small>HP {{ member.currentHp }} / {{ member.maxHp }}</small>
            </div>
            <button
              type="button"
              class="pc-button"
              :disabled="party.length <= 1"
              @click="$emit('deposit', index)">
              Depositar
            </button>
          </li>
          <li v-if="!party.length" class="pc-list__empty">Sem Pokémon</li>
        </ul>
      </article>

      <article class="pc-panel__column">
        <h3>Box</h3>
        <ul class="pc-list">
          <li v-for="(member, index) in box" :key="member.id" class="pc-list__item">
            <div>
              <p class="pc-list__name">{{ member.speciesName }} <span>Lv. {{ member.level }}</span></p>
              <small>HP {{ member.currentHp }} / {{ member.maxHp }}</small>
            </div>
            <button
              type="button"
              class="pc-button"
              :disabled="party.length >= 6"
              @click="$emit('withdraw', index)">
              Retirar
            </button>
          </li>
          <li v-if="!box.length" class="pc-list__empty">Box vazia</li>
        </ul>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { PartyPokemon } from '../../game/types/pokemon';

defineProps<{
  party: PartyPokemon[];
  box: PartyPokemon[];
}>();

defineEmits<{
  deposit: [index: number];
  withdraw: [index: number];
  back: [];
}>();
</script>

<style scoped>
.pc-panel {
  background: #ffffff;
  border-radius: 1rem;
  padding: 1.5rem;
  border: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.pc-panel__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pc-panel__label {
  margin: 0;
  font-size: 0.85rem;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pc-panel__title {
  margin: 0;
}

.pc-panel__back {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  border-radius: 0.75rem;
  padding: 0.5rem 1rem;
  cursor: pointer;
}

.pc-panel__columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}

.pc-panel__column h3 {
  margin-top: 0;
  margin-bottom: 0.5rem;
}

.pc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.pc-list__item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}

.pc-list__name {
  margin: 0;
  font-weight: 600;
}

.pc-list__name span {
  color: #475569;
  font-size: 0.9rem;
}

.pc-list__empty {
  padding: 0.75rem;
  border: 1px dashed #cbd5e1;
  border-radius: 0.75rem;
  text-align: center;
  color: #94a3b8;
}

.pc-button {
  border: none;
  border-radius: 0.75rem;
  padding: 0.5rem 0.9rem;
  background: #2563eb;
  color: #ffffff;
  cursor: pointer;
}

.pc-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
