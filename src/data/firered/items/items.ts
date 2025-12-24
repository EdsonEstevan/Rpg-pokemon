import type { ItemDef, ItemId } from '@/game/types/items';
import { EVO_STONES } from '@/game/items/items';

export const fireRedItems: ItemDef[] = [
  {
    id: 'potion',
    name: 'Poção',
    description: 'Recupera um pouco do HP do seu Pokémon.',
    kind: 'heal_hp',
    healAmount: 20,
  },
  {
    id: 'poke-ball',
    name: 'Poké Bola',
    description: 'Arremesse para tentar capturar um Pokémon selvagem.',
    kind: 'capture',
    ballBonus: 1,
  },
  {
    id: 'great-ball',
    name: 'Great Ball',
    description: 'Uma Poké Bola com melhor taxa de captura.',
    kind: 'capture',
    ballBonus: 1.5,
  },
  {
    id: 'ultra-ball',
    name: 'Ultra Ball',
    description: 'Uma Poké Bola com alta taxa de captura.',
    kind: 'capture',
    ballBonus: 2,
  },
  {
    id: 'master-ball',
    name: 'Master Ball',
    description: 'Captura qualquer Pokémon sem falhar.',
    kind: 'capture',
    ballBonus: 255,
  },
  {
    id: 'net-ball',
    name: 'Net Ball',
    description: 'Funciona melhor em Pokémon do tipo Água ou Inseto.',
    kind: 'capture',
  },
  {
    id: 'repeat-ball',
    name: 'Repeat Ball',
    description: 'Melhor para espécies que você já capturou.',
    kind: 'capture',
  },
  {
    id: 'nest-ball',
    name: 'Nest Ball',
    description: 'Funciona melhor em Pokémon de nível baixo.',
    kind: 'capture',
  },
  {
    id: 'timer-ball',
    name: 'Timer Ball',
    description: 'Fica melhor quanto mais turnos a batalha durar.',
    kind: 'capture',
  },
  {
    id: 'antidote',
    name: 'Antídoto',
    description: 'Cura envenenamento.',
    kind: 'heal_status',
    statusType: 'poison',
  },
  {
    id: 'awakening',
    name: 'Awakening',
    description: 'Acorda um Pokémon adormecido.',
    kind: 'heal_status',
    statusType: 'sleep',
  },
  {
    id: 'burn-heal',
    name: 'Burn Heal',
    description: 'Cura queimaduras.',
    kind: 'heal_status',
    statusType: 'burn',
  },
  {
    id: 'ice-heal',
    name: 'Ice Heal',
    description: 'Descongela um Pokémon.',
    kind: 'heal_status',
    statusType: 'freeze',
  },
  {
    id: 'paralyze-heal',
    name: 'Paralyze Heal',
    description: 'Cura paralisia.',
    kind: 'heal_status',
    statusType: 'paralysis',
  },
  {
    id: 'revive',
    name: 'Revive',
    description: 'Revive um Pokémon desmaiado com metade do HP.',
    kind: 'revive',
  },
  ...EVO_STONES,
];

export const fireRedItemsById: Record<ItemId, ItemDef> = fireRedItems.reduce(
  (map, item) => ({
    ...map,
    [item.id]: item,
  }),
  {} as Record<ItemId, ItemDef>,
);
