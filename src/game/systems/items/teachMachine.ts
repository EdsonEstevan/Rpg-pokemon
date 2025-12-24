import { getMachine, getMachineCompatibility, getMove } from '@/data/firered/dexDB';
import { createMoveSlot } from '../../core/moveSlots';
import { createEmptyMachineTeach, type GameMode, type GameState } from '../../engine/gameState';
import type { MachineId } from '../../types/machines';
import type { MoveId } from '../../types/pokemon';

const appendUiMessage = (state: GameState, message: string): GameState => ({
  ...state,
  uiMessage: message,
  uiMessageLog: [...(state.uiMessageLog ?? []), message],
});

const consumeMachine = (machines: Record<MachineId, number>, machineId: MachineId, qty = 1) => {
  const current = machines[machineId] ?? 0;
  const nextQty = Math.max(0, current - qty);
  return { ...machines, [machineId]: nextQty } as Record<MachineId, number>;
};

export type TeachMachineResult = {
  state: GameState;
  ok: boolean;
  messages: string[];
  waitingForChoice: boolean;
};

const failResult = (state: GameState, message: string): TeachMachineResult => {
  const updated = appendUiMessage(state, message);
  return { state: updated, ok: false, messages: [message], waitingForChoice: false };
};

export const teachMachineToPokemon = (
  state: GameState,
  machineId: MachineId,
  partyIndex: number,
  returnMode: GameMode,
): TeachMachineResult => {
  const machine = getMachine(machineId);
  if (!machine) {
    return failResult(state, 'Máquina desconhecida.');
  }

  const machines = state.machines ?? {};
  const qty = machines[machineId] ?? 0;
  if (machine.kind === 'tm' && qty <= 0) {
    return failResult(state, 'Você não tem essa TM.');
  }
  if (machine.kind === 'hm' && qty <= 0) {
    return failResult(state, 'Você não tem essa HM.');
  }

  const member = state.party[partyIndex];
  if (!member) {
    return failResult(state, 'Escolha um Pokémon válido.');
  }

  const compat = getMachineCompatibility(member.speciesId);
  const canLearn = machine.kind === 'tm' ? compat.tm.includes(machineId) : compat.hm.includes(machineId);
  if (!canLearn) {
    return failResult(state, 'Esse Pokémon não pode aprender esse golpe.');
  }

  const moveId = machine.moveId as MoveId;
  if (member.moves.some((slot) => slot.id === moveId)) {
    return failResult(state, 'Esse Pokémon já conhece esse golpe.');
  }

  const moveData = getMove(moveId);
  const moveName = moveData?.name ?? moveId;

  if (member.moves.length < 4) {
    const updatedMoves = [...member.moves, createMoveSlot(moveId)];
    const party = [...state.party];
    party[partyIndex] = { ...member, moves: updatedMoves };

    const nextMachines = machine.kind === 'tm' ? consumeMachine(machines, machineId, 1) : machines;
    const message = `${member.speciesName} aprendeu ${moveName}!`;
    const nextState: GameState = appendUiMessage(
      { ...state, party, machines: nextMachines },
      message,
    );

    return { state: nextState, ok: true, messages: [message], waitingForChoice: false };
  }

  const promptState: GameState = {
    ...state,
    machineTeach: {
      active: true,
      machineId,
      moveId,
      kind: machine.kind,
      partyIndex,
      returnMode,
    },
    mode: 'moveLearn',
  };

  const promptMessage = `${member.speciesName} quer aprender ${moveName}. Escolha um golpe para esquecer.`;
  return {
    state: appendUiMessage(promptState, promptMessage),
    ok: true,
    messages: [promptMessage],
    waitingForChoice: true,
  };
};

export const confirmMachineTeach = (state: GameState, slotIndex: number): TeachMachineResult => {
  const teach = state.machineTeach ?? createEmptyMachineTeach(state.mode);
  if (!teach.active || teach.machineId === null || teach.moveId === null || teach.partyIndex === null) {
    return failResult(state, 'Nada para aprender.');
  }

  const member = state.party[teach.partyIndex];
  if (!member) {
    const cleared = createEmptyMachineTeach(teach.returnMode);
    return {
      state: { ...state, machineTeach: cleared, mode: teach.returnMode },
      ok: false,
      messages: ['Pokémon não encontrado.'],
      waitingForChoice: false,
    };
  }

  if (slotIndex < 0 || slotIndex >= member.moves.length) {
    return failResult(state, 'Escolha um slot válido.');
  }

  const machine = getMachine(teach.machineId);
  const machines = state.machines ?? {};
  const moveData = getMove(teach.moveId);
  const moveName = moveData?.name ?? teach.moveId;
  const replacedMove = member.moves[slotIndex];
  if (!replacedMove) {
    return failResult(state, 'Escolha um slot válido.');
  }
  const replacedName = getMove(replacedMove.id)?.name ?? replacedMove.id;

  const updatedMoves = [...member.moves];
  updatedMoves[slotIndex] = createMoveSlot(teach.moveId);
  const party = [...state.party];
  party[teach.partyIndex] = { ...member, moves: updatedMoves };

  const nextMachines = machine?.kind === 'tm' ? consumeMachine(machines, teach.machineId, 1) : machines;
  const messages = [`${member.speciesName} esqueceu ${replacedName}!`, `${member.speciesName} aprendeu ${moveName}!`];

  const cleared = createEmptyMachineTeach(teach.returnMode);
  const nextState: GameState = appendUiMessage(
    { ...state, party, machines: nextMachines, machineTeach: cleared, mode: teach.returnMode },
    messages[messages.length - 1] ?? moveName,
  );

  return { state: nextState, ok: true, messages, waitingForChoice: false };
};

export const cancelMachineTeach = (state: GameState): TeachMachineResult => {
  const teach = state.machineTeach ?? createEmptyMachineTeach(state.mode);
  if (!teach.active || teach.machineId === null || teach.moveId === null || teach.partyIndex === null) {
    return failResult(state, 'Nada para cancelar.');
  }

  const member = state.party[teach.partyIndex];
  const moveData = getMove(teach.moveId);
  const moveName = moveData?.name ?? teach.moveId;
  const message = member ? `${member.speciesName} não aprendeu ${moveName}.` : 'Aprendizado cancelado.';

  const cleared = createEmptyMachineTeach(teach.returnMode);
  const nextState: GameState = appendUiMessage({ ...state, machineTeach: cleared, mode: teach.returnMode }, message);

  return { state: nextState, ok: false, messages: [message], waitingForChoice: false };
};
