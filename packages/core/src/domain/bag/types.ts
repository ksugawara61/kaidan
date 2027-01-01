import type { Item } from "../item/types.ts";

/** 装備している持ち物の id（weapon・shield） */
export type Equipment = Readonly<Partial<Record<"weapon" | "shield", number>>>;

/**
 * 持ち物と装備。ゲームの状態（domain/state の GameState）はこの型を平らに合わせて持つ。
 * bag は親の状態を知らず、書き換える関数は domain/bag/bag.ts にまとめる
 */
export type Bag = {
  /** 持ち物。並びは拾った順 */
  readonly inventory: readonly Item[];
  readonly equipment: Equipment;
};
