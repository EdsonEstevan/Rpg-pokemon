import type { GameState } from '../engine/gameState';

export type SaveSlot = 1 | 2 | 3;

export interface SaveData {
  version: 1;
  savedAt: string; // ISO string
  gameState: GameState;
  currentSceneId: string | null;
}

const prefix = 'firered_text_save_v1_slot_';

const slotKey = (slot: SaveSlot) => `${prefix}${slot}`;

export function saveToSlot(slot: SaveSlot, data: SaveData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const payload = JSON.stringify(data);
    window.localStorage.setItem(slotKey(slot), payload);
  } catch (err) {
    console.error('Failed to save slot', slot, err);
  }
}

export function loadFromSlot(slot: SaveSlot): SaveData | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(slotKey(slot));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (parsed.version !== 1) {
      return null;
    }
    return parsed as SaveData;
  } catch (err) {
    console.error('Failed to load slot', slot, err);
    return null;
  }
}

export function deleteSlot(slot: SaveSlot): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(slotKey(slot));
  } catch (err) {
    console.error('Failed to delete slot', slot, err);
  }
}

export function listSlots(): Array<{ slot: SaveSlot; exists: boolean; meta: { savedAt: string; locationId?: string | null } | null }> {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [1, 2, 3].map((slot) => ({ slot: slot as SaveSlot, exists: false, meta: null }));
  }
  const slots: SaveSlot[] = [1, 2, 3];
  return slots.map((slot) => {
    const data = loadFromSlot(slot);
    return {
      slot,
      exists: Boolean(data),
      meta: data
        ? {
            savedAt: data.savedAt,
            locationId: data.gameState?.locationId ?? null,
          }
        : null,
    };
  });
}
