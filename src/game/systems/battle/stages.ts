import type { BattlePokemon } from '../../types/battle';

export const clampStage = (value: number): number => Math.max(-6, Math.min(6, value));

const stageLabels: Record<string, string> = {
  atk: 'Attack',
  def: 'Defense',
  spAtk: 'Sp. Attack',
  spDef: 'Sp. Defense',
  speed: 'Speed',
  accuracy: 'Accuracy',
  evasion: 'Evasion',
};

export type StageStat = keyof BattlePokemon['stages'];

export const getStageMultiplier = (stat: StageStat, stage: number): number => {
  if (stat === 'accuracy' || stat === 'evasion') {
    if (stage >= 0) {
      return (3 + stage) / 3;
    }
    return 3 / (3 + Math.abs(stage));
  }

  if (stage >= 0) {
    return (2 + stage) / 2;
  }
  return 2 / (2 + Math.abs(stage));
};

export const applyStageChange = (
  pokemon: BattlePokemon,
  stat: StageStat,
  delta: number,
): { pokemon: BattlePokemon; message: string } => {
  const current = pokemon.stages[stat];
  const next = clampStage(current + delta);

  if (next === current) {
    const limitMsg = delta > 0 ? 'Não pode subir mais!' : 'Não pode cair mais!';
    return { pokemon, message: limitMsg };
  }

  const message = delta > 0 ? `${stageLabels[stat]} subiu!` : `${stageLabels[stat]} caiu!`;
  return {
    pokemon: {
      ...pokemon,
      stages: {
        ...pokemon.stages,
        [stat]: next,
      },
    },
    message,
  };
};
