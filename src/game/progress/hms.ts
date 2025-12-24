export const HMS = {
  cut: { moveId: 'cut', label: 'Cut', requiredBadgeId: 'boulder' },
  flash: { moveId: 'flash', label: 'Flash', requiredBadgeId: 'boulder' },
  'rock-smash': { moveId: 'rock-smash', label: 'Rock Smash', requiredBadgeId: 'thunder' },
  strength: { moveId: 'strength', label: 'Strength', requiredBadgeId: 'rainbow' },
  surf: { moveId: 'surf', label: 'Surf', requiredBadgeId: 'soul' },
  fly: { moveId: 'fly', label: 'Fly', requiredBadgeId: 'thunder' },
} as const;

export type HMId = keyof typeof HMS;
