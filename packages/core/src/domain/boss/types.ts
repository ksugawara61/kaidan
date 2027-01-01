import type { Dir, Pos } from "../grid/types.ts";

/** ボスの大技。名前・溜める手数・強さは domain/boss の表に書く */
export type BossMove = "charge" | "sweep" | "breath";

/**
 * 大技の予告。cells の床が赤くなり、ボスが wait 回動くと放つ（その前にプレイヤーはよけられる）。
 * dir は放つ向き（突進・火の息）
 */
export type Telegraph = {
  readonly move: BossMove;
  readonly cells: readonly Pos[];
  readonly wait: number;
  readonly dir: Dir;
};

/** 眠り・鈍足のように、ボスに効く時間が短く、かけるたびに効きにくくなる状態異常 */
export type Resisted = "sleep" | "slow";

/**
 * 最下階のボスの戦いの状態。telegraph は予告中の大技、stunned は大技を外して動けない残りの手数、
 * cooldown は次の大技までの手数、enraged は体力が半分を切って怒っている、resisted はかけられた回数。
 * exposed は今の隙を作った大技（その大技に使う部位がむき出し）、wear はその部位に与えた痛手の合計、
 * broken は部位を壊した（角を折った・尾を切った）。部位は domain/boss の BOSS_PARTS に書く
 */
export type BossState = {
  readonly telegraph?: Telegraph;
  readonly stunned: number;
  readonly exposed?: BossMove;
  readonly wear?: number;
  readonly broken?: boolean;
  readonly cooldown: number;
  readonly enraged: boolean;
  readonly resisted: Readonly<Partial<Record<Resisted, number>>>;
};
