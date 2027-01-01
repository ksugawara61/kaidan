import type { MaterialKind } from "../../../shared/material/types.ts";

/**
 * 道中の床に落ちている素材。1 階ごとに tries 回、percent % の確率で 1 つ置き、種類は kinds から選ぶ。
 * 最下階（ボスの大部屋）には置かない
 */
export const FLOOR_MATERIALS: {
  readonly tries: number;
  readonly percent: number;
  readonly kinds: readonly MaterialKind[];
} = { tries: 2, percent: 25, kinds: ["bone", "scrap"] };
