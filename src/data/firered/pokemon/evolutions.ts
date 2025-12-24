import type { SpeciesId } from '@/game/types/pokemon';

export interface LevelEvolution {
  from: SpeciesId;
  to: SpeciesId;
  level: number;
}

const generated = import.meta.glob('./generated/level-evolutions.json', { eager: true });
const generatedEvos = (generated['./generated/level-evolutions.json'] as { default: LevelEvolution[] } | undefined)?.default;

const manualEvos: LevelEvolution[] = [
  { from: 1, to: 2, level: 16 },
  { from: 2, to: 3, level: 32 },
  { from: 4, to: 5, level: 16 },
  { from: 5, to: 6, level: 36 },
  { from: 7, to: 8, level: 16 },
  { from: 8, to: 9, level: 36 },
];

export const fireRedEvolutions: LevelEvolution[] = generatedEvos ?? manualEvos;
