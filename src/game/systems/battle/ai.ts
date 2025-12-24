import type { MoveData, MoveId } from '../../types/pokemon';
import type { BattlePokemon } from '../../types/battle';

const isStatusMove = (move: MoveData) => (move.power ?? 0) <= 0;

const randomChoice = <T>(arr: T[]): T | undefined => (arr.length ? arr[Math.floor(Math.random() * arr.length)] : undefined);

export const chooseEnemyMove = (
  enemy: BattlePokemon,
  movesDb: Map<MoveId, MoveData>,
): number | 'struggle' | null => {
  const fallbackIndex = enemy.moves.findIndex((slot) => slot.currentPp > 0);
  const moves = enemy.moves
    .map((slot, index) => ({ index, slot, data: movesDb.get(slot.id) }))
    .filter((entry): entry is { index: number; slot: BattlePokemon['moves'][number]; data: MoveData } =>
      Boolean(entry.data) && entry.slot.currentPp > 0,
    );

  if (!moves.length) {
    return 'struggle';
  }

  const scored = moves.map(({ index, slot, data }) => {
    const power = data.power ?? 0;
    const accuracy = data.accuracy ?? 0;
    const isStatus = isStatusMove(data);
    const score = isStatus ? -1 : power;
    return { index, score, accuracy, isStatus, slot };
  });

  const maxPower = Math.max(...scored.map((m) => (m.isStatus ? 0 : m.score)));

  if (maxPower > 0) {
    const bestPower = scored.filter((m) => !m.isStatus && m.score === maxPower);
    const bestAcc = Math.max(...bestPower.map((m) => m.accuracy));
    const finalists = bestPower.filter((m) => m.accuracy === bestAcc);
    if (finalists.length === 1) {
      return finalists[0]?.index ?? fallbackIndex;
    }

    const pick = randomChoice(finalists);
    return pick?.index ?? bestPower[0]?.index ?? fallbackIndex;
  }

  const statusOnly = scored.filter((m) => m.isStatus);
  const pick = randomChoice(statusOnly);
  return pick?.index ?? moves[0]?.index ?? fallbackIndex;
};
