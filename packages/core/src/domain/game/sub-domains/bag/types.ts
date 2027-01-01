import type { Materials } from "../../../shared/material/types.ts";
import type { Item } from "../../shared/item/types.ts";

/** 装備している持ち物の id（weapon・shield） */
export type Equipment = Readonly<Partial<Record<"weapon" | "shield", number>>>;

/**
 * 持ち歩いている物（持ち物・装備・お金・素材）。階を降りても変わらない。
 * ゲームの状態（domain/game の GameState）は bag の項目にこの型を入れて持つ。
 * bag は親の状態を知らず、持ち物と装備を書き換える関数は domain/bag/index.ts にまとめる
 */
export type Bag = {
  /** 持ち物。並びは拾った順 */
  readonly inventory: readonly Item[];
  readonly equipment: Equipment;
  /** 持っているお金（ゴールド） */
  readonly gold: number;
  /** この冒険で集めた素材。持ち物の枠は使わず、冒険が終わると持ち帰る（倒れたら半分） */
  readonly materials: Materials;
};
