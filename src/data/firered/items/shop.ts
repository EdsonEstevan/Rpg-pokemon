import type { ItemId } from '@/game/types/items';

export interface ShopItem {
  id: ItemId;
  name: string;
  price: number;
}

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'potion',
    name: 'Potion',
    price: 300,
  },
  {
    id: 'poke-ball',
    name: 'Poké Ball',
    price: 200,
  },
  {
    id: 'great-ball',
    name: 'Great Ball',
    price: 600,
  },
  {
    id: 'ultra-ball',
    name: 'Ultra Ball',
    price: 1200,
  },
];
