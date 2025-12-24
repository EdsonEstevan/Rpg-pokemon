import type { GameState } from '../engine/gameState';
import { startWildBattle } from '../systems/battle/battleEngine';
import { encounterZones } from '../../data/firered/encounters/zones';
import type { EncounterMethod, EncounterSlot } from './types';
import type { KeyItemId } from '../progress/keyItems';

const rollWeightedSlot = (slots: EncounterSlot[], rng: () => number): EncounterSlot | null => {
  const total = slots.reduce((sum, slot) => sum + Math.max(0, slot.weight), 0);
  if (total <= 0) {
    return null;
  }
  const roll = rng() * total;
  let acc = 0;
  for (const slot of slots) {
    acc += Math.max(0, slot.weight);
    if (roll <= acc) {
      return slot;
    }
  }
  return slots[slots.length - 1] ?? null;
};

const rollLevel = (min: number, max: number, rng: () => number): number => {
  if (max < min) {
    return min;
  }
  const span = max - min + 1;
  return min + Math.floor(rng() * span);
};

export type EncounterResult = {
  state: GameState;
  started: boolean;
  reason?: 'no_table' | 'no_slot' | 'no_party' | 'bite_fail' | 'missing_rod';
};

export const tryStartEncounter = (
  state: GameState,
  zoneId: string,
  method: EncounterMethod,
  rng: () => number = Math.random,
): EncounterResult => {
  const zone = encounterZones.find((z) => z.id === zoneId);
  const table = zone?.tables?.[method];

  if (!table) {
    const uiMessage = 'Sem encontros para este método.';
    const nextState: GameState = {
      ...state,
      uiMessage,
      uiMessageLog: [...(state.uiMessageLog ?? []), uiMessage],
    };
    return { state: nextState, started: false, reason: 'no_table' };
  }

  const rodRequirements: Partial<Record<EncounterMethod, KeyItemId>> = {
    fish_old: 'old-rod',
    fish_good: 'good-rod',
    fish_super: 'super-rod',
  };

  const requiredRodId = rodRequirements[method];
  if (requiredRodId && !state.playerProgress?.keyItems?.[requiredRodId]) {
    const uiMessage = 'Você não tem a vara de pesca adequada.';
    const nextState: GameState = {
      ...state,
      uiMessage,
      uiMessageLog: [...(state.uiMessageLog ?? []), uiMessage],
    };
    return { state: nextState, started: false, reason: 'missing_rod' };
  }

  if (table.method.startsWith('fish_')) {
    const biteRate = typeof table.biteRate === 'number' ? table.biteRate : 0;
    if (rng() > biteRate) {
      const uiMessage = 'Nada mordeu…';
      const nextState: GameState = {
        ...state,
        uiMessage,
        uiMessageLog: [...(state.uiMessageLog ?? []), uiMessage],
      };
      return { state: nextState, started: false, reason: 'bite_fail' };
    }
    const biteMessage = 'Oh! Algo fisgou!';
    state = {
      ...state,
      uiMessage: biteMessage,
      uiMessageLog: [...(state.uiMessageLog ?? []), biteMessage],
    };
  }

  const slot = rollWeightedSlot(table.slots, rng);
  if (!slot) {
    const uiMessage = 'Nenhum encontro disponível.';
    const nextState: GameState = {
      ...state,
      uiMessage,
      uiMessageLog: [...(state.uiMessageLog ?? []), uiMessage],
    };
    return { state: nextState, started: false, reason: 'no_slot' };
  }

  const level = rollLevel(slot.minLevel, slot.maxLevel, rng);
  const returnSceneId = state.uiReturnSceneId ?? state.currentSceneId ?? '';
  const nextState = startWildBattle(state, slot.speciesId, level, returnSceneId);

  if (nextState.mode !== 'battle') {
    const uiMessage = nextState.uiMessage ?? 'Não foi possível iniciar o encontro.';
    return {
      state: {
        ...nextState,
        uiMessage,
        uiMessageLog: [...(nextState.uiMessageLog ?? []), uiMessage],
      },
      started: false,
      reason: 'no_party',
    };
  }

  return { state: nextState, started: true };
};
