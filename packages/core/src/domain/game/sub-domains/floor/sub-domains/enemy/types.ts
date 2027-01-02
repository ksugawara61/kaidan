import type { Actor, EnemyKind, Speed } from "#game/shared/actor/types.ts";
import type { Item } from "#game/shared/item/types.ts";

export type Enemy = Actor & {
  readonly kind: EnemyKind;
  /** 行動のためにためた力。毎ターン速さの分だけたまり、2 たまるごとに 1 回動く（domain/enemy） */
  readonly energy: number;
  /** 盗んで持っている道具。倒すと落とす */
  readonly carrying?: Item;
  /** 持っているお金。倒すと落とす */
  readonly gold?: number;
};

/**
 * 特技。split: 傷つくと分裂する。steal: 殴る代わりに道具を盗んで遠くへ逃げる。rust: 殴ると装備が錆びる。
 * magic: 離れた一直線上から魔法を撃つ。drain: 殴るとレベルを下げることがある。dormant: 眠っていて、隣に来ると起きる。
 * shop: 店主。怒らせるまで動かない（shop/rules）。封印されると使えない
 */
export type Ability =
  | "split"
  | "steal"
  | "rust"
  | "magic"
  | "drain"
  | "dormant"
  | "shop";

export type EnemyStats = {
  readonly name: string;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  /** 地下 1 階で倒したときの経験値 */
  readonly xp: number;
  /** この深さから出る */
  readonly minDepth: number;
  /** この階より深くには出ない（浅い階の弱い敵）。ないなら底まで出る */
  readonly maxDepth?: number;
  readonly speed: Speed;
  readonly ability?: Ability;
  /** 占めるマスの一辺。ボスは 2（2 × 2 マス）、ほかは 1（省く）。pos は左上のマス（domain/enemy/footprint） */
  readonly size?: number;
};
