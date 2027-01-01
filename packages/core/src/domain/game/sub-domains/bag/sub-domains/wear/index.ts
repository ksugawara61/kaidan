import { ITEM_DEFS } from "../../../../shared/item/defs.ts";
import type { Item } from "../../../../shared/item/types.ts";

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
