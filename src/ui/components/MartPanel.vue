<template>
  <section class="mart-panel">
    <header class="mart-panel__header">
      <div>
        <p class="mart-panel__label">Poké Mart</p>
        <h2 class="mart-panel__title">Comprar Itens</h2>
      </div>
      <button type="button" class="mart-panel__back" @click="$emit('back')">Voltar</button>
    </header>

    <p class="mart-panel__money">Dinheiro: ${{ money }}</p>

    <ul class="mart-list">
      <li v-for="item in shopItems" :key="item.id" class="mart-list__item">
        <div>
          <p class="mart-list__name">{{ item.name }}</p>
          <small>Preço: ${{ item.price }}</small>
          <p class="mart-list__stock">Você tem: {{ inventory[item.id] ?? 0 }}</p>
        </div>
        <button
          type="button"
          class="mart-button"
          :disabled="money < item.price"
          @click="$emit('buy', item.id)">
          Comprar
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import type { Inventory, ItemId } from '../../game/types/items';
import { SHOP_ITEMS } from '@/data/firered/items/shop';

defineProps<{
  money: number;
  inventory: Inventory;
}>();

defineEmits<{
  buy: [itemId: ItemId];
  back: [];
}>();

const shopItems = SHOP_ITEMS;
</script>

<style scoped>
.mart-panel {
  background: #ffffff;
  border-radius: 1rem;
  padding: 1.5rem;
  border: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.mart-panel__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mart-panel__label {
  margin: 0;
  font-size: 0.85rem;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.mart-panel__title {
  margin: 0;
}

.mart-panel__back {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  border-radius: 0.75rem;
  padding: 0.5rem 1rem;
  cursor: pointer;
}

.mart-panel__money {
  margin: 0;
  font-weight: 600;
}

.mart-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.mart-list__item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}

.mart-list__name {
  margin: 0;
  font-weight: 600;
}

.mart-list__stock {
  margin: 0.35rem 0 0;
  color: #475569;
}

.mart-button {
  border: none;
  border-radius: 0.75rem;
  padding: 0.5rem 0.9rem;
  background: #22c55e;
  color: #ffffff;
  cursor: pointer;
}

.mart-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
