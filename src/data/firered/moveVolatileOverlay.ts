export const MOVE_VOLATILES: Record<string, any> = {
  'confuse-ray': { kind: 'confuse', chance: 100, minTurns: 1, maxTurns: 4 },
  supersonic: { kind: 'confuse', chance: 100, minTurns: 1, maxTurns: 4 },
  attract: { kind: 'attract', chance: 100 },
  bite: { kind: 'flinch', chance: 30 },
  headbutt: { kind: 'flinch', chance: 30 },
  'rock-slide': { kind: 'flinch', chance: 30 },
  wrap: { kind: 'trap', chance: 100, minTurns: 2, maxTurns: 5 },
  bind: { kind: 'trap', chance: 100, minTurns: 2, maxTurns: 5 },
  'fire-spin': { kind: 'trap', chance: 100, minTurns: 2, maxTurns: 5 },
  clamp: { kind: 'trap', chance: 100, minTurns: 2, maxTurns: 5 },
  'sand-tomb': { kind: 'trap', chance: 100, minTurns: 2, maxTurns: 5 },
};
