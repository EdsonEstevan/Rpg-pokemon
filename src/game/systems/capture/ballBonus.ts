import type { ItemId } from '../../types/items';
import type { TypeName } from '../../types/pokemon';

export interface BallBonusContext {
  targetTypes: TypeName[];
  targetLevel: number;
  turnsPassed: number; // 0 on first turn
  dexOwned: boolean;
}

export const getBallBonus = (ballId: ItemId, ctx: BallBonusContext): number => {
  const { targetTypes, targetLevel, turnsPassed, dexOwned } = ctx;
  const isBugOrWater = targetTypes.includes('bug') || targetTypes.includes('water');

  switch (ballId) {
    case 'great-ball':
      return 1.5;
    case 'ultra-ball':
      return 2;
    case 'net-ball':
      return isBugOrWater ? 3 : 1;
    case 'repeat-ball':
      return dexOwned ? 3 : 1;
    case 'nest-ball': {
      const bonus = (40 - targetLevel) / 10;
      return Math.max(bonus, 1);
    }
    case 'timer-ball': {
      const bonus = 1 + 0.1 * turnsPassed;
      return Math.min(bonus, 4);
    }
    default:
      return 1;
  }
};
