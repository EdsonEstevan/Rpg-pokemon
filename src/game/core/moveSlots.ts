import { getMove } from '@/data/firered/dexDB';
import type { MoveData, MoveId, MoveSlot } from '../types/pokemon';

const defaultMaxPp = 35;

const resolveMaxPp = (moveId: MoveId): number => {
  const data: MoveData | undefined = getMove(moveId);
  return data?.pp ?? defaultMaxPp;
};

export const createMoveSlot = (moveId: MoveId): MoveSlot => {
  const maxPp = resolveMaxPp(moveId);
  return { id: moveId, currentPp: maxPp, maxPp };
};

export const normalizeMoveSlots = (moves: Array<MoveId | MoveSlot>): MoveSlot[] => {
  return moves.map((slot) => {
    if (typeof slot === 'string') {
      return createMoveSlot(slot);
    }

    const maxPp = slot.maxPp ?? resolveMaxPp(slot.id);
    const currentPp = Math.min(slot.currentPp ?? maxPp, maxPp);
    return { id: slot.id, currentPp, maxPp };
  });
};

export const ensureMoveSlots = (moves: Array<MoveId | MoveSlot>): MoveSlot[] => {
  const normalized = normalizeMoveSlots(moves);
  return normalized.length ? normalized : [createMoveSlot('tackle' as MoveId)];
};

export const restoreMoveSlots = (moves: Array<MoveId | MoveSlot>): MoveSlot[] =>
  normalizeMoveSlots(moves).map((slot) => ({ ...slot, currentPp: slot.maxPp }));
