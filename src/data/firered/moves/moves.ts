import generatedMovesJson from '../generated/moves.json';
import type { MoveData } from '../../../game/types/pokemon';

const manualMoves: MoveData[] = [
  {
    id: 'tackle',
    name: 'Tackle',
    type: 'normal',
    category: 'physical',
    power: 40,
    accuracy: 100,
    pp: 35,
  },
  {
    id: 'growl',
    name: 'Growl',
    type: 'normal',
    category: 'status',
    pp: 40,
    accuracy: 100,
    effect: { kind: 'stage', stat: 'atk', delta: -1, target: 'opponent' },
  },
  {
    id: 'leech-seed',
    name: 'Leech Seed',
    type: 'grass',
    category: 'status',
    pp: 10,
    accuracy: 90,
    effect: { kind: 'leechSeed' },
  },
  {
    id: 'scratch',
    name: 'Scratch',
    type: 'normal',
    category: 'physical',
    power: 40,
    accuracy: 100,
    pp: 35,
  },
  {
    id: 'ember',
    name: 'Ember',
    type: 'fire',
    category: 'special',
    power: 40,
    accuracy: 100,
    pp: 25,
  },
  {
    id: 'tail-whip',
    name: 'Tail Whip',
    type: 'normal',
    category: 'status',
    pp: 30,
    accuracy: 100,
    effect: { kind: 'stage', stat: 'def', delta: -1, target: 'opponent' },
  },
  {
    id: 'water-gun',
    name: 'Water Gun',
    type: 'water',
    category: 'special',
    power: 40,
    accuracy: 100,
    pp: 25,
  },
  {
    id: 'gust',
    name: 'Gust',
    type: 'flying',
    category: 'special',
    power: 40,
    accuracy: 100,
    pp: 35,
  },
  {
    id: 'string-shot',
    name: 'String Shot',
    type: 'bug',
    category: 'status',
    pp: 40,
    accuracy: 95,
  },
  {
    id: 'poison-powder',
    name: 'Poison Powder',
    type: 'poison',
    category: 'status',
    pp: 35,
    accuracy: 75,
    status: 'poison',
    statusChance: 1,
  },
  {
    id: 'poison-sting',
    name: 'Poison Sting',
    type: 'poison',
    category: 'physical',
    power: 15,
    accuracy: 100,
    pp: 35,
  },
  {
    id: 'sand-attack',
    name: 'Sand-Attack',
    type: 'ground',
    category: 'status',
    accuracy: 100,
    pp: 15,
    effect: { kind: 'stage', stat: 'accuracy', delta: -1, target: 'opponent' },
  },
  {
    id: 'sleep-powder',
    name: 'Sleep Powder',
    type: 'grass',
    category: 'status',
    pp: 15,
    accuracy: 75,
    status: 'sleep',
    statusChance: 1,
    statusTurns: 3,
  },
];
const baseMoves: MoveData[] = (Array.isArray(generatedMovesJson) && generatedMovesJson.length
  ? generatedMovesJson
  : []) as MoveData[];

const mergedMoves: MoveData[] = [...baseMoves];
manualMoves.forEach((manual) => {
  const idx = mergedMoves.findIndex((m) => m.id === manual.id);
  if (idx >= 0) {
    mergedMoves[idx] = { ...mergedMoves[idx], ...manual };
  } else {
    mergedMoves.push(manual);
  }
});

export const fireRedMoves: MoveData[] = mergedMoves;
