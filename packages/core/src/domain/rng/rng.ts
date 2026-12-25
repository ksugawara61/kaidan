/**
 * シード付き乱数（mulberry32）。
 * 状態は 32 ビット整数 1 つだけなので、GameState に入れて JSON で保存できる。
 */
export type Rng = {
  /** 0 以上 1 未満 */
  next: () => number;
  /** min 以上 max 以下の整数 */
  int: (min: number, max: number) => number;
  pick: <T>(items: readonly T[]) => T;
  /** 今の内部状態。GameState に書き戻す */
  state: () => number;
};

export const seedToState = (seed: number): number => seed >>> 0;

export const createRng = (initialState: number): Rng => {
  let s = initialState >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) =>
    min + Math.floor(next() * (max - min + 1));
  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) throw new Error("pick from empty array");
    return items[int(0, items.length - 1)] as T;
  };
  return { next, int, pick, state: () => s };
};
