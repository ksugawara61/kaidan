import { ITEM_DEFS } from "#game/shared/item/defs.ts";
import type { Item } from "#game/shared/item/types.ts";

/**
 * 武器・盾の傷み方。rust は錆びたときに一気に下がる段数、sharpenTurns は砥石で研ぐのにかかる手数。
 * 何回使うと 1 下がるかは職業ごとに決まる（domain/job の wearEvery）
 */
export const WEAR = { rust: 2, sharpenTurns: 5 } as const;

/** 傷んで下がる強さの幅。元の強さの半分（切り捨て）まで下がり、そこで止まる */
export const wearLimit = (item: Item): number =>
  Math.floor(ITEM_DEFS[item.kind].power / 2);

/** 強さを notches 段下げる（下がる幅まで） */
const dull = (item: Item, notches: number): Item => ({
  ...item,
  plus: Math.max(-wearLimit(item), item.plus - notches),
});

/** 1 回使った。every 回たまると強さが 1 下がって数え直す。下がりきっていれば数えない */
export const wearOnce = (item: Item, every: number): Item => {
  if (item.plus <= -wearLimit(item)) return item;
  const wear = (item.wear ?? 0) + 1;
  return wear >= every ? { ...dull(item, 1), wear: 0 } : { ...item, wear };
};

/** 錆びて、強さが一気に WEAR.rust 段下がる */
export const rustItem = (item: Item): Item => dull(item, WEAR.rust);

/** 砥石で研いで、元の強さに戻す */
export const sharpenItem = (item: Item): Item => ({
  ...item,
  plus: 0,
  wear: 0,
});

/** 傷んで強さが下がっているか */
export const isDull = (item: Item): boolean => item.plus < 0;

/**
 * 傷みの残り。left は元の強さの半分まで下がりきるまでに使える回数、total は傷んでいないときの回数
 * （下がる幅 × 職業の every）。下がる幅が 0 の物は total も 0 で、傷まない
 */
export const wearLeft = (
  item: Item,
  every: number,
): { left: number; total: number } => {
  const total = wearLimit(item) * every;
  const used = -item.plus * every + (item.wear ?? 0);
  return { left: Math.max(0, total - used), total };
};
