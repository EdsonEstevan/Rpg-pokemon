import type { GameStateSnapshot } from '../engine/gameState';

const STORAGE_KEY = 'pokemon-text-rpg:save';

export function saveGame(snapshot: GameStateSnapshot): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

export function loadGame(): GameStateSnapshot | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as GameStateSnapshot) : null;
}

export function clearGame(): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  window.localStorage.removeItem(STORAGE_KEY);
}
