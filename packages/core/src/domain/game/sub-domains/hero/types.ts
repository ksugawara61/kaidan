import type { Actor } from "#game/shared/actor/types.ts";
import type { Dir } from "#game/shared/grid/types.ts";

/**
 * プレイヤーその人。体と強さ・向き・レベル・満腹度で、階を降りても変わらない。
 * ゲームの状態（domain/game の GameState）は hero の項目にこの型を入れて持つ
 */
export type Hero = {
  /** プレイヤーの体と強さ。装備の上乗せは含まない（game/rules/combat の armed で足す） */
  readonly player: Actor;
  /** プレイヤーの向き。最後に動いた・攻撃した・向き直った方向 */
  readonly facing: Dir;
  /** プレイヤーのレベル。1 から始まる */
  readonly level: number;
  /** 今のレベルになってからためた経験値 */
  readonly xp: number;
  /** 満腹度。10 ターンごとに 1 減り、0 になると毎ターン体力が減る */
  readonly fullness: number;
  readonly maxFullness: number;
};
