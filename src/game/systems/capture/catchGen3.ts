export interface CatchGen3Input {
  maxHp: number;
  currentHp: number;
  catchRate: number;
  ballBonus: number;
  statusBonus: number;
  rng?: () => number;
}

export interface CatchGen3Result {
  caught: boolean;
  shakes: 0 | 1 | 2 | 3;
  X: number;
  Y?: number;
}

const randomInt16 = (rng: () => number) => Math.floor(rng() * 65536);
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function computeCatchGen3(input: CatchGen3Input): CatchGen3Result {
  const rng = input.rng ?? Math.random;
  const maxHp = Math.max(input.maxHp, 1);
  const currentHp = clamp(input.currentHp, 0, maxHp);
  const base = ((3 * maxHp - 2 * currentHp) * input.catchRate * input.ballBonus) / (3 * maxHp);
  const X = Math.max(1, Math.floor(base * input.statusBonus));

  if (X >= 255) {
    return { caught: true, shakes: 3, X };
  }

  const Y = Math.floor(1048560 / Math.sqrt(Math.sqrt(16711680 / X)));

  for (let i = 0; i < 4; i += 1) {
    const r = randomInt16(rng);
    if (r >= Y) {
      return { caught: false, shakes: i as 0 | 1 | 2 | 3, X, Y };
    }
  }

  return { caught: true, shakes: 3, X, Y };
}
