import type { MoveId, SpeciesId } from '@/game/types/pokemon';

export interface TrainerTeamMember {
  speciesId: SpeciesId;
  level: number;
  moves?: MoveId[];
}

export interface TrainerDefinition {
  id: string;
  name: string;
  rewardMoney: number;
  team: TrainerTeamMember[];
}

export const fireRedTrainers: TrainerDefinition[] = [
  {
    id: 'route1_youngster_1',
    name: 'Youngster',
    rewardMoney: 120,
    team: [
      {
        speciesId: 19, // Rattata
        level: 4,
      },
      {
        speciesId: 16, // Pidgey
        level: 4,
      },
    ],
  },
  {
    id: 'route1_seed_tester',
    name: 'Botânico',
    rewardMoney: 180,
    team: [
      {
        speciesId: 1,
        level: 7,
        moves: ['leech-seed', 'tackle', 'growl'],
      },
    ],
  },
  {
    id: 'viridian_forest_bugcatcher_1',
    name: 'Bug Catcher',
    rewardMoney: 140,
    team: [
      {
        speciesId: 10,
        level: 6,
        moves: ['tackle', 'string-shot'],
      },
    ],
  },
  {
    id: 'type_tester',
    name: 'Instrutor de Tipos',
    rewardMoney: 0,
    team: [
      {
        speciesId: 92, // Gastly
        level: 5,
        moves: ['tackle', 'growl'],
      },
      {
        speciesId: 74, // Geodude
        level: 5,
        moves: ['tackle', 'tail-whip'],
      },
      {
        speciesId: 16, // Pidgey com Gust para super efetivo em Grass
        level: 5,
        moves: ['gust', 'sand-attack'],
      },
    ],
  },
];

export const fireRedTrainersById = fireRedTrainers.reduce<Record<string, TrainerDefinition>>((acc, trainer) => {
  acc[trainer.id] = trainer;
  return acc;
}, {});
