export type ItemId =
  | 'potion'
  | 'poke-ball'
  | 'great-ball'
  | 'ultra-ball'
  | 'master-ball'
  | 'net-ball'
  | 'repeat-ball'
  | 'nest-ball'
  | 'timer-ball'
  | 'antidote'
  | 'awakening'
  | 'burn-heal'
  | 'ice-heal'
  | 'paralyze-heal'
  | 'revive'
  | 'fire-stone'
  | 'water-stone'
  | 'thunder-stone'
  | 'leaf-stone'
  | 'moon-stone';

export type Inventory = Record<ItemId, number>;

export interface ItemDef {
  id: ItemId;
  name: string;
  description: string;
  kind: 'heal_hp' | 'heal_status' | 'revive' | 'capture' | 'evo-stone';
  healAmount?: number;
  statusType?: 'poison' | 'burn' | 'paralysis' | 'sleep' | 'freeze';
  ballBonus?: number;
}
