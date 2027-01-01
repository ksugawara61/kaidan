/** 満腹度。最大 100 で始まり、10 ターンごとに 1 減る。0 になると毎ターン体力が 1 減る */
export const HUNGER = { max: 100, interval: 10, warn: 20 } as const;

export type Digested = {
  readonly fullness: number;
  /** 満腹度が 0 で、体力が減る */
  readonly starving: boolean;
  /** 減ったことで出すログ（しきい値をまたいだとき） */
  readonly message?: string;
};

/** turn が終わったときの満腹度 */
export const digest = (fullness: number, turn: number): Digested => {
  const next =
    turn % HUNGER.interval === 0 ? Math.max(0, fullness - 1) : fullness;
  const crossed = (line: number) => fullness > line && next <= line;
  const message = crossed(0)
    ? "お腹が空いて倒れそうだ……"
    : crossed(HUNGER.warn)
      ? "お腹が減ってきた。"
      : undefined;
  return {
    fullness: next,
    starving: next === 0,
    ...(message ? { message } : {}),
  };
};

/** 体力が自然に 1 戻る間隔（ターン） */
const REGEN_INTERVAL = 10;

/** turn が終わったときの体力。満腹度があれば自然に回復し、空腹（starving）なら 1 減る */
export const nextHp = (
  player: { hp: number; maxHp: number },
  turn: number,
  starving: boolean,
): number => {
  if (player.hp <= 0) return player.hp;
  if (starving) return player.hp - 1;
  const regen = turn % REGEN_INTERVAL === 0;
  return regen ? Math.min(player.maxHp, player.hp + 1) : player.hp;
};

/** 食べて満腹度を回復する。最大を超えた分は捨てる */
export const eat = (
  hunger: { fullness: number; maxFullness: number },
  amount: number,
): number => Math.min(hunger.maxFullness, hunger.fullness + amount);
