import type { Actor, EnemyKind } from "../../../../shared/actor/types.ts";
import type { Item } from "../../../../shared/item/types.ts";

export type Enemy = Actor & {
  readonly kind: EnemyKind;
  /** 行動のためにためた力。毎ターン速さの分だけたまり、2 たまるごとに 1 回動く（domain/enemy） */
  readonly energy: number;
  /** 盗んで持っている道具。倒すと落とす */
  readonly carrying?: Item;
  /** 持っているお金。倒すと落とす */
  readonly gold?: number;
};
