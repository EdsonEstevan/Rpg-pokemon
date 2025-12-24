import type { BattleVolatiles } from '@/game/types/battle';
import type { StatusName } from '@/game/types/pokemon';

export type BadgeCode = 'PSN' | 'BRN' | 'PAR' | 'SLP' | 'FRZ' | 'CNF' | 'LUV' | 'TRP' | 'SEED' | '';

export type BadgeInput = {
  status?: StatusName | null;
  volatiles?: BattleVolatiles | null;
  seededBy?: unknown;
  seeded?: boolean;
};

export const getPokemonBadges = (input: BadgeInput): BadgeCode[] => {
  const badges: BadgeCode[] = [];
  const status = input.status ?? 'none';
  switch (status) {
    case 'poison':
      badges.push('PSN');
      break;
    case 'burn':
      badges.push('BRN');
      break;
    case 'paralysis':
      badges.push('PAR');
      break;
    case 'sleep':
      badges.push('SLP');
      break;
    case 'freeze':
      badges.push('FRZ');
      break;
    default:
      break;
  }

  const vol = input.volatiles ?? undefined;
  if (vol?.confusedTurns && vol.confusedTurns > 0) {
    badges.push('CNF');
  }
  if (vol?.infatuatedBy) {
    badges.push('LUV');
  }
  if (vol?.trapped) {
    badges.push('TRP');
  }

  if (input.seeded || input.seededBy) {
    badges.push('SEED');
  }

  return badges;
};
