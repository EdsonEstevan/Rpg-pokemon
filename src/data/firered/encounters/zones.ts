import type { EncounterZone } from '../../../game/encounters/types';

export const encounterZones: EncounterZone[] = [
  {
    id: 'test_zone',
    name: 'Zona de Teste',
    tables: {
      grass: {
        method: 'grass',
        slots: [
          { speciesId: 16, minLevel: 2, maxLevel: 5, weight: 45 }, // pidgey
          { speciesId: 19, minLevel: 2, maxLevel: 5, weight: 45 }, // rattata
          { speciesId: 10, minLevel: 3, maxLevel: 5, weight: 10 }, // caterpie
        ],
      },
      cave: {
        method: 'cave',
        slots: [
          { speciesId: 41, minLevel: 4, maxLevel: 7, weight: 70 }, // zubat
          { speciesId: 74, minLevel: 4, maxLevel: 7, weight: 30 }, // geodude
        ],
      },
      water: {
        method: 'water',
        slots: [
          { speciesId: 129, minLevel: 5, maxLevel: 10, weight: 70 }, // magikarp
          { speciesId: 72, minLevel: 5, maxLevel: 10, weight: 30 }, // tentacool
        ],
      },
      fish_old: {
        method: 'fish_old',
        biteRate: 0.5,
        slots: [{ speciesId: 129, minLevel: 5, maxLevel: 10, weight: 100 }],
      },
      fish_good: {
        method: 'fish_good',
        biteRate: 0.6,
        slots: [
          { speciesId: 129, minLevel: 10, maxLevel: 20, weight: 70 },
          { speciesId: 118, minLevel: 10, maxLevel: 20, weight: 30 }, // goldeen
        ],
      },
      fish_super: {
        method: 'fish_super',
        biteRate: 0.7,
        slots: [
          { speciesId: 118, minLevel: 15, maxLevel: 25, weight: 60 },
          { speciesId: 119, minLevel: 20, maxLevel: 30, weight: 40 }, // seaking
        ],
      },
    },
  },
];
