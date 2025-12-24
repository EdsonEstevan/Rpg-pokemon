import type { SpeciesId } from '@/game/types/pokemon';

export interface ItemEvolutionRule {
  trigger: 'use-item';
  itemId: string;
  to: SpeciesId;
}

export interface TradeEvolutionRule {
  trigger: 'trade';
  to: SpeciesId;
}

export type EvolutionRule = ItemEvolutionRule | TradeEvolutionRule;

export type EvolutionMap = Record<SpeciesId, EvolutionRule[]>;

export const manualItemEvolutions: EvolutionMap = {
  25: [{ trigger: 'use-item', itemId: 'thunder-stone', to: 26 }],
  30: [{ trigger: 'use-item', itemId: 'moon-stone', to: 31 }],
  33: [{ trigger: 'use-item', itemId: 'moon-stone', to: 34 }],
  35: [{ trigger: 'use-item', itemId: 'moon-stone', to: 36 }],
  37: [{ trigger: 'use-item', itemId: 'fire-stone', to: 38 }],
  39: [{ trigger: 'use-item', itemId: 'moon-stone', to: 40 }],
  64: [{ trigger: 'trade', to: 65 }],
  44: [{ trigger: 'use-item', itemId: 'leaf-stone', to: 45 }],
  58: [{ trigger: 'use-item', itemId: 'fire-stone', to: 59 }],
  61: [{ trigger: 'use-item', itemId: 'water-stone', to: 62 }],
  67: [{ trigger: 'trade', to: 68 }],
  70: [{ trigger: 'use-item', itemId: 'leaf-stone', to: 71 }],
  75: [{ trigger: 'trade', to: 76 }],
  90: [{ trigger: 'use-item', itemId: 'water-stone', to: 91 }],
  93: [{ trigger: 'trade', to: 94 }],
  102: [{ trigger: 'use-item', itemId: 'leaf-stone', to: 103 }],
  120: [{ trigger: 'use-item', itemId: 'water-stone', to: 121 }],
  133: [
    { trigger: 'use-item', itemId: 'water-stone', to: 134 },
    { trigger: 'use-item', itemId: 'thunder-stone', to: 135 },
    { trigger: 'use-item', itemId: 'fire-stone', to: 136 },
  ],
};
