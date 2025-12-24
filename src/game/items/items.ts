import type { ItemDef, ItemId } from '../types/items';

export const EVO_STONE_IDS: ItemId[] = [
  'fire-stone',
  'water-stone',
  'thunder-stone',
  'leaf-stone',
  'moon-stone',
];

export const EVO_STONES: ItemDef[] = [
  {
    id: 'fire-stone',
    name: 'Fire Stone',
    description: 'Faz certos Pokémon evoluírem com o poder do fogo.',
    kind: 'evo-stone',
  },
  {
    id: 'water-stone',
    name: 'Water Stone',
    description: 'Faz certos Pokémon evoluírem com o poder da água.',
    kind: 'evo-stone',
  },
  {
    id: 'thunder-stone',
    name: 'Thunder Stone',
    description: 'Faz certos Pokémon evoluírem com um choque elétrico.',
    kind: 'evo-stone',
  },
  {
    id: 'leaf-stone',
    name: 'Leaf Stone',
    description: 'Faz certos Pokémon evoluírem com a energia da folha.',
    kind: 'evo-stone',
  },
  {
    id: 'moon-stone',
    name: 'Moon Stone',
    description: 'Faz certos Pokémon evoluírem com o brilho lunar.',
    kind: 'evo-stone',
  },
];

export const isEvoStone = (itemId: ItemId): boolean => EVO_STONE_IDS.includes(itemId);
