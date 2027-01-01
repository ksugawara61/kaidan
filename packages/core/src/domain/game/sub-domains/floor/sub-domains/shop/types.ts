import type { Dir, RoomRect } from "../../../../shared/grid/types.ts";

/**
 * この階の店。room は rooms の位置、keeper は店主の敵 id、angry は払わずに出たか店主を殴った。
 * mat は部屋の中に敷いた 3 × 3 の風呂敷で、売り物はここにだけ並び、ここに置いた物だけを買い取る
 */
export type Shop = Readonly<
  Record<"room" | "keeper", number> & { angry: boolean; mat: RoomRect }
>;

/**
 * 店主の確認。払っていない物か売るために置いた物があるまま、風呂敷の外へ dir の方向に歩こうとした。
 * answer 行動で答えるまで歩かない（ほかの行動をすると確認は取り下げる）
 */
export type ShopPrompt = { readonly dir: Dir };
