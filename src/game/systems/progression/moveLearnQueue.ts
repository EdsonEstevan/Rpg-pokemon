import { getLevelUpMoves, getMove } from '@/data/firered/dexDB';
import type { GameState } from '../../engine/gameState';
import type { MoveId, MoveSlot } from '../../types/pokemon';
import { createMoveSlot } from '../../core/moveSlots';

export type MoveLearnQueueStage = 'idle' | 'choose';

export interface MoveLearnQueueState {
  active: boolean;
  pokemonPartyIndex: number | null;
  pendingMoves: MoveId[];
  currentMoveId: MoveId | null;
  stage: MoveLearnQueueStage;
  returnMode: 'battle' | 'story';
}

const resetQueueState = (returnMode: 'battle' | 'story' = 'story'): MoveLearnQueueState => ({
  active: false,
  pokemonPartyIndex: null,
  pendingMoves: [],
  currentMoveId: null,
  stage: 'idle',
  returnMode,
});

const appendUiMessage = (state: GameState, message: string): GameState => ({
  ...state,
  uiMessage: message,
  uiMessageLog: [...(state.uiMessageLog ?? []), message],
});

const collectLevelUpMovesInRange = (speciesId: number, fromLevel: number, toLevel: number): MoveId[] => {
  if (toLevel <= fromLevel) return [];
  const moves: MoveId[] = [];
  for (let level = fromLevel + 1; level <= toLevel; level += 1) {
    const entries = getLevelUpMoves(speciesId, level);
    for (const entry of entries) {
      moves.push(entry.moveId);
    }
  }
  return moves;
};

export const enqueueLevelUpMoves = (
  state: GameState,
  partyIndex: number,
  fromLevel: number,
  toLevel: number,
  returnMode: 'battle' | 'story',
): GameState => {
  if (!state.party[partyIndex] || toLevel <= fromLevel) {
    return state;
  }

  const baseQueue = state.moveLearnQueue ?? resetQueueState(returnMode);
  const samePokemon = baseQueue.active && baseQueue.pokemonPartyIndex === partyIndex;
  const queue: MoveLearnQueueState = samePokemon ? baseQueue : resetQueueState(returnMode);

  const member = state.party[partyIndex];
  const newMoves = collectLevelUpMovesInRange(member.speciesId, fromLevel, toLevel);
  if (!newMoves.length) {
    return state;
  }

  const existing = new Set(queue.pendingMoves);
  member.moves.forEach((slot) => existing.add(slot.id));

  const pendingMoves = [...queue.pendingMoves];
  for (const moveId of newMoves) {
    if (existing.has(moveId)) continue;
    pendingMoves.push(moveId);
    existing.add(moveId);
  }

  return {
    ...state,
    moveLearnQueue: {
      ...queue,
      active: pendingMoves.length > 0,
      pokemonPartyIndex: pendingMoves.length > 0 ? partyIndex : queue.pokemonPartyIndex,
      pendingMoves,
      returnMode,
    },
  };
};

export const processMoveLearnQueue = (
  state: GameState,
): { state: GameState; messages: string[]; waitingForChoice: boolean } => {
  let working = state;
  let messages: string[] = [];
  let queue = working.moveLearnQueue ?? resetQueueState('story');
  const partyIndex = queue.pokemonPartyIndex;

  if (!queue.active || !queue.pendingMoves.length || partyIndex === null) {
    const nextQueue = resetQueueState(queue.returnMode);
    const nextMode = queue.returnMode === 'battle' && working.battle ? 'battle' : 'story';
    return {
      state: { ...working, moveLearnQueue: nextQueue, mode: nextMode },
      messages,
      waitingForChoice: false,
    };
  }

  while (queue.pendingMoves.length > 0) {
    const member = working.party[partyIndex];
    if (!member) {
      const cleared = resetQueueState(queue.returnMode);
      return {
        state: { ...working, moveLearnQueue: cleared, mode: cleared.returnMode },
        messages,
        waitingForChoice: false,
      };
    }

    const moveId = queue.pendingMoves[0];
    if (!moveId) {
      const pendingMoves = queue.pendingMoves.slice(1);
      queue = { ...queue, pendingMoves, currentMoveId: null, stage: 'idle', active: pendingMoves.length > 0 };
      continue;
    }
    const moveData = getMove(moveId);
    const moveName = moveData?.name ?? moveId;

    if (member.moves.some((slot: MoveSlot) => slot.id === moveId)) {
      const pendingMoves = queue.pendingMoves.slice(1);
      queue = { ...queue, pendingMoves, currentMoveId: null, stage: 'idle', active: pendingMoves.length > 0 };
      continue;
    }

    const prompt = `${member.speciesName} está tentando aprender ${moveName}!`;
    working = appendUiMessage(working, prompt);
    messages.push(prompt);

    if (member.moves.length < 4) {
      const updatedMoves = [...member.moves, createMoveSlot(moveId)];
      const updatedMember = { ...member, moves: updatedMoves };
      const party = [...working.party];
      party[partyIndex] = updatedMember;

      const learned = `${updatedMember.speciesName} aprendeu ${moveName}!`;
      working = appendUiMessage({ ...working, party }, learned);
      messages.push(learned);

      const pendingMoves = queue.pendingMoves.slice(1);
      queue = { ...queue, pendingMoves, currentMoveId: null, stage: 'idle', active: pendingMoves.length > 0 };
      continue;
    }

    queue = { ...queue, currentMoveId: moveId, stage: 'choose' };
    working = { ...working, moveLearnQueue: queue, mode: 'moveLearn' };
    return { state: working, messages, waitingForChoice: true };
  }

  const finishedQueue = resetQueueState(queue.returnMode);
  const nextMode = queue.returnMode === 'battle' && working.battle ? 'battle' : 'story';
  working = { ...working, moveLearnQueue: finishedQueue, mode: nextMode };

  return { state: working, messages, waitingForChoice: false };
};

export const skipCurrentMove = (
  state: GameState,
): { state: GameState; messages: string[]; waitingForChoice: boolean } => {
  const queue = state.moveLearnQueue ?? resetQueueState('story');
  if (!queue.active || queue.currentMoveId === null || queue.pendingMoves.length === 0) {
    return { state, messages: [], waitingForChoice: false };
  }

  const member = queue.pokemonPartyIndex !== null ? state.party[queue.pokemonPartyIndex] : null;
  const moveData = getMove(queue.currentMoveId);
  const moveName = moveData?.name ?? queue.currentMoveId;

  let working = state;
  const messages: string[] = [];

  if (member) {
    const skipped = `${member.speciesName} não aprendeu ${moveName}.`;
    working = appendUiMessage(state, skipped);
    messages.push(skipped);
  }

  const [, ...rest] = queue.pendingMoves;
  const nextQueue: MoveLearnQueueState = {
    ...queue,
    pendingMoves: rest,
    currentMoveId: null,
    stage: 'idle',
    active: rest.length > 0,
  };
  working = { ...working, moveLearnQueue: nextQueue, mode: queue.returnMode };

  return processMoveLearnQueue(working);
};

export const replaceMoveInQueue = (
  state: GameState,
  slotIndex: number,
): { state: GameState; messages: string[]; waitingForChoice: boolean } => {
  const queue = state.moveLearnQueue ?? resetQueueState('story');
  if (!queue.active || queue.currentMoveId === null || queue.pokemonPartyIndex === null) {
    return { state, messages: [], waitingForChoice: false };
  }

  const member = state.party[queue.pokemonPartyIndex];
  if (!member || slotIndex < 0 || slotIndex >= member.moves.length) {
    return { state, messages: [], waitingForChoice: false };
  }

  const moveId = queue.currentMoveId;
  const moveData = getMove(moveId);
  const moveName = moveData?.name ?? moveId;
  const replacedMove = member.moves[slotIndex];
  if (!replacedMove) {
    return { state, messages: [], waitingForChoice: false };
  }
  const replacedMoveName = getMove(replacedMove.id)?.name ?? replacedMove.id;

  const updatedMoves = [...member.moves];
  updatedMoves[slotIndex] = createMoveSlot(moveId);
  const updatedMember = { ...member, moves: updatedMoves };
  const party = [...state.party];
  party[queue.pokemonPartyIndex] = updatedMember;

  let working = { ...state, party };
  const messages: string[] = [];

  const forgotMsg = `${updatedMember.speciesName} esqueceu ${replacedMoveName}!`;
  const learnedMsg = `${updatedMember.speciesName} aprendeu ${moveName}!`;
  working = appendUiMessage(working, forgotMsg);
  working = appendUiMessage(working, learnedMsg);
  messages.push(forgotMsg, learnedMsg);

  const [, ...rest] = queue.pendingMoves;
  const nextQueue: MoveLearnQueueState = {
    ...queue,
    pendingMoves: rest,
    currentMoveId: null,
    stage: 'idle',
    active: rest.length > 0,
  };
  working = { ...working, moveLearnQueue: nextQueue, mode: queue.returnMode };

  return processMoveLearnQueue(working);
};

export const resetMoveLearnQueue = (state: GameState): GameState => {
  const queue = state.moveLearnQueue ?? resetQueueState('story');
  const cleared = resetQueueState(queue.returnMode);
  return { ...state, moveLearnQueue: cleared, mode: cleared.returnMode };
};
