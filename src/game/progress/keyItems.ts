export const KEY_ITEMS = [
  { id: 'town-map', name: 'Town Map' },
  { id: 'pokedex', name: 'Pokédex' },
  { id: 'running-shoes', name: 'Running Shoes' },
  { id: 'bike-voucher', name: 'Bike Voucher' },
  { id: 'ss-ticket', name: 'S.S. Ticket' },
  { id: 'old-rod', name: 'Old Rod' },
  { id: 'good-rod', name: 'Good Rod' },
  { id: 'super-rod', name: 'Super Rod' },
] as const;

export type KeyItem = (typeof KEY_ITEMS)[number];
export type KeyItemId = KeyItem['id'];

export const emptyKeyItems = KEY_ITEMS.reduce<Record<KeyItemId, number>>((acc, item) => {
  acc[item.id] = 0;
  return acc;
}, {} as Record<KeyItemId, number>);

export const ensureKeyItems = (keyItems?: Record<KeyItemId, number>): Record<KeyItemId, number> => ({
  ...emptyKeyItems,
  ...(keyItems ?? {}),
});

export const hasKeyItem = (keyItems: Record<KeyItemId, number> | undefined, keyItemId: KeyItemId): boolean =>
  Boolean(keyItems?.[keyItemId]);
