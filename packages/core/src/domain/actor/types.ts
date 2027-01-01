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
