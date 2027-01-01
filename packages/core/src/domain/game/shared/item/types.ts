import type { GearKind } from "../../../shared/material/types.ts";

/** 道具の種類。名前と効き目は domain/item の表に書く */
export type ItemKind =
  | "bread"
  | "big-bread"
  | "potion-heal"
  | "potion-life"
  | "potion-strength"
  | "potion-poison"
  | "potion-sleep"
  | "potion-confuse"
  | "potion-haste"
  | "tablet-blast"
  | "tablet-map"
  | "tablet-identify"
  | "tablet-hunger"
  | "tablet-sleep"
  | "staff-sleep"
  | "staff-slow"
  | "staff-seal"
  | "staff-knock"
  | "staff-bolt"
  | "arrow"
  | "dagger"
  | "sword"
  | "axe"
  | "wood-shield"
  | "iron-shield"
  | "whetstone"
  | GearKind;

export type Item = {
  readonly id: number;
  readonly kind: ItemKind;
  /** 束の本数（矢）か、残りの回数（杖）。どちらでもない道具は 1 */
  readonly count: number;
  /**
   * 武器・盾の強さの増減。使って傷むと 1 ずつ下がり（-1 など）、砥石で研ぐと 0 に戻る。
   * 下がるのは元の強さの半分まで（domain/wear）。ほかの道具は 0
   */
  readonly plus: number;
  /** 武器は当てた、盾は受けた回数。決まった回数たまると plus が 1 下がって 0 に戻る。なければ 0 */
  readonly wear?: number;
  /** 店で拾ってまだ払っていない値段（ゴールド） */
  readonly unpaid?: number;
};
