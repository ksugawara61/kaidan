import type { Conditions } from "../condition/types.ts";
import type { Pos } from "../grid/types.ts";

/** 盤面で動くもの（プレイヤーと敵）の体と強さ */
export type Actor = {
  readonly id: number;
  readonly pos: Pos;
  readonly hp: number;
  readonly maxHp: number;
  readonly atk: number;
  readonly def: number;
  /** かかっている状態異常。なければ省く */
  readonly conditions?: Conditions;
};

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
  | "moss-toad"
  | "frost-wolf"
  | "ash-dragon";

/** 速さ。ふつうは 1 ターンに 1 回、速いと 2 回、遅いと 2 ターンに 1 回動く */
export type Speed = "slow" | "normal" | "fast";
