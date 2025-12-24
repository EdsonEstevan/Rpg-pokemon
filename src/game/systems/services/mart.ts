import type { GameState } from '../../engine/gameState';
import type { ItemId } from '../../types/items';
import { SHOP_ITEMS } from '@/data/firered/items/shop';

export const buyItem = (state: GameState, itemId: ItemId, qty: number): GameState => {
  const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
  if (!item || qty <= 0) {
    return state;
  }

  const cost = item.price * qty;
  if (state.money < cost) {
    return state;
  }

  const nextInventory = {
    ...state.inventory,
    [itemId]: (state.inventory[itemId] ?? 0) + qty,
  };

  return {
    ...state,
    inventory: nextInventory,
    money: state.money - cost,
  };
};
