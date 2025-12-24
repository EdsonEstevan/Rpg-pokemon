export const BADGES = [
  { id: 'boulder', name: 'Boulder Badge' },
  { id: 'cascade', name: 'Cascade Badge' },
  { id: 'thunder', name: 'Thunder Badge' },
  { id: 'rainbow', name: 'Rainbow Badge' },
  { id: 'soul', name: 'Soul Badge' },
  { id: 'marsh', name: 'Marsh Badge' },
  { id: 'volcano', name: 'Volcano Badge' },
  { id: 'earth', name: 'Earth Badge' },
] as const;

export type BadgeId = (typeof BADGES)[number]['id'];
