import { ITEM_DEFS } from "../../../../shared/item/defs.ts";
import type { Item } from "../../../../shared/item/types.ts";

/** 分類ごとの値段のもと（ゴールド）。武器・盾は強さ、矢は 1 本あたり */
const BASE_PRICE = {
  food: 30,
  potion: 50,
  tablet: 60,
  staff: 120,
  arrow: 3,
  weapon: 40,
  shield: 40,
  tool: 80,
} as const;

/** 店で売るときの値段 */
export const priceOf = (item: Item): number => {
  const def = ITEM_DEFS[item.kind];
  const base = BASE_PRICE[def.category];
  switch (def.category) {
    case "arrow":
      return base * item.count;
    case "weapon":
    case "shield":
      return Math.max(10, base * (def.power + item.plus));
    case "food":
      return base + def.power;
    default:
      return base;
  }
};

/** 店が出る深さと確率（1 / SHOP_ODDS）、並べる品数、売り物を並べる風呂敷の一辺（マス） */
export const SHOP = {
  minDepth: 2,
  odds: 3,
  minItems: 4,
  maxItems: 8,
  mat: 3,
} as const;

/**
 * 1 つの階に落ちているお金の山の数と、1 山の額（深さを掛ける）。
 * 敵は 1 / enemyOdds の確率でお金を持っている
 */
export const GOLD = {
  minPiles: 1,
  maxPiles: 3,
  minAmount: 10,
  maxAmount: 30,
  enemyOdds: 4,
} as const;

/** 店に置いた自分の物を売る値段（売り値の半分） */
export const sellPriceOf = (item: Item): number =>
  Math.floor(priceOf(item) / 2);
