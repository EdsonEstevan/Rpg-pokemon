import type { PokemonLearnset } from '../../../game/types/pokemon';

const generated = import.meta.glob('./generated/learnsets.json', { eager: true });
const generatedLearnsets = (generated['./generated/learnsets.json'] as { default: PokemonLearnset[] } | undefined)?.default;

const manualLearnsets: PokemonLearnset[] = [
  {
    speciesId: 1,
    moves: [
      { level: 1, moveId: 'tackle' },
      { level: 3, moveId: 'growl' },
      { level: 7, moveId: 'leech-seed' },
    ],
  },
  {
    speciesId: 4,
    moves: [
      { level: 1, moveId: 'scratch' },
      { level: 1, moveId: 'growl' },
      { level: 7, moveId: 'ember' },
    ],
  },
  {
    speciesId: 7,
    moves: [
      { level: 1, moveId: 'tackle' },
      { level: 4, moveId: 'tail-whip' },
      { level: 7, moveId: 'water-gun' },
    ],
  },
  {
    speciesId: 16,
    moves: [
      { level: 1, moveId: 'tackle' },
      { level: 5, moveId: 'gust' },
    ],
  },
  {
    speciesId: 10,
    moves: [
      { level: 1, moveId: 'tackle' },
      { level: 3, moveId: 'string-shot' },
    ],
  },
  {
    speciesId: 13,
    moves: [
      { level: 1, moveId: 'poison-sting' },
      { level: 4, moveId: 'string-shot' },
    ],
  },
];

export const fireRedLearnsets: PokemonLearnset[] = generatedLearnsets ?? manualLearnsets;
