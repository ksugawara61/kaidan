import type { Actor } from "../actor/types.ts";
import type { Item } from "../item/types.ts";

/** 敵の種類。名前と強さは domain/enemy の表に書く */
export type EnemyKind =
  | "rat"
  | "goblin"
  | "orc"
  | "bat"
  | "jelly"
  | "thief"
  | "rustbug"
  | "mage"
  | "wraith"
  | "sleeper"
  | "brute"
  | "berserker"
  | "sorcerer"
  | "knight"
  | "shopkeeper"
  | "horned-beast"
  | "ash-dragon";

export type Enemy = Actor & {
  readonly kind: EnemyKind;
  /** 行動のためにためた力。毎ターン速さの分だけたまり、2 たまるごとに 1 回動く（domain/enemy） */
  readonly energy: number;
  /** 盗んで持っている道具。倒すと落とす */
  readonly carrying?: Item;
  /** 持っているお金。倒すと落とす */
  readonly gold?: number;
};
