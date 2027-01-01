import { GEAR_DEFS, GEARS } from "../../../shared/gear/index.ts";
import type { GearKind } from "../../../shared/material/types.ts";
import type { ItemKind } from "./types.ts";

/** 道具の分類。使ったときの動詞と、持ち物の画面での並びを決める */
export type ItemCategory =
  | "food"
  | "potion"
  | "tablet"
  | "arrow"
  | "staff"
  | "weapon"
  | "shield"
  | "tool";

export type ItemDef = {
  readonly name: string;
  readonly category: ItemCategory;
  /**
   * 食べ物: 満腹度の回復。薬: 体力の回復。武器・盾: 攻撃・防御の上乗せ。矢: 当たったときの強さ。
   * 杖: 当たったときのダメージ（吹き飛ばし・いかずち）。道具（砥石）: 0
   */
  readonly power: number;
  /** この深さから落ちている */
  readonly minDepth: number;
  /** 落ちている道具を選ぶときの重み */
  readonly weight: number;
};

/**
 * 職業ごとの初期装備（domain/job の starter）。武器・盾はどれも落ちていないし店にも並ばない（重み 0）。
 * 工房で作った装備を持ち込むと、その枠は差し替える
 */
const STARTER_ITEMS = {
  dagger: {
    name: "短剣",
    category: "weapon",
    power: 2,
    minDepth: 999,
    weight: 0,
  },
  sword: { name: "剣", category: "weapon", power: 2, minDepth: 999, weight: 0 },
  axe: { name: "斧", category: "weapon", power: 3, minDepth: 999, weight: 0 },
  "wood-shield": {
    name: "木の盾",
    category: "shield",
    power: 1,
    minDepth: 999,
    weight: 0,
  },
  "iron-shield": {
    name: "鉄の盾",
    category: "shield",
    power: 2,
    minDepth: 999,
    weight: 0,
  },
} as const satisfies Record<string, ItemDef>;

/** 工房の装備も落ちていないし店にも並ばない（重み 0）。強さは domain/gear の表から */
const GEAR_ITEMS = Object.fromEntries(
  GEARS.map((kind) => {
    const { name, slot, power } = GEAR_DEFS[kind];
    return [kind, { name, category: slot, power, minDepth: 999, weight: 0 }];
  }),
) as Record<GearKind, ItemDef>;

export const ITEM_DEFS: Readonly<Record<ItemKind, ItemDef>> = {
  bread: { name: "パン", category: "food", power: 50, minDepth: 1, weight: 13 },
  "big-bread": {
    name: "大きなパン",
    category: "food",
    power: 100,
    minDepth: 3,
    weight: 5,
  },
  "potion-heal": {
    name: "回復の薬",
    category: "potion",
    power: 25,
    minDepth: 1,
    weight: 8,
  },
  "potion-life": {
    name: "命の薬",
    category: "potion",
    power: 5,
    minDepth: 2,
    weight: 3,
  },
  "potion-strength": {
    name: "力の薬",
    category: "potion",
    power: 1,
    minDepth: 2,
    weight: 3,
  },
  /** 飲むと体力が 5 減り、攻撃が 1 下がる */
  "potion-poison": {
    name: "毒の薬",
    category: "potion",
    power: 5,
    minDepth: 1,
    weight: 4,
  },
  "potion-sleep": {
    name: "眠り薬",
    category: "potion",
    power: 0,
    minDepth: 1,
    weight: 4,
  },
  "potion-confuse": {
    name: "混乱の薬",
    category: "potion",
    power: 0,
    minDepth: 2,
    weight: 3,
  },
  "potion-haste": {
    name: "速さの薬",
    category: "potion",
    power: 0,
    minDepth: 2,
    weight: 3,
  },
  "tablet-blast": {
    name: "雷の石板",
    category: "tablet",
    power: 10,
    minDepth: 1,
    weight: 4,
  },
  "tablet-map": {
    name: "地図の石板",
    category: "tablet",
    power: 0,
    minDepth: 1,
    weight: 4,
  },
  /** 持ち物の分からない道具を 1 つ鑑定する */
  "tablet-identify": {
    name: "鑑定の石板",
    category: "tablet",
    power: 0,
    minDepth: 1,
    weight: 5,
  },
  /** 読むと満腹度が 40 減る */
  "tablet-hunger": {
    name: "腹ぺこの石板",
    category: "tablet",
    power: 40,
    minDepth: 1,
    weight: 3,
  },
  "tablet-sleep": {
    name: "眠りの石板",
    category: "tablet",
    power: 0,
    minDepth: 2,
    weight: 4,
  },
  "staff-sleep": {
    name: "眠りの杖",
    category: "staff",
    power: 0,
    minDepth: 1,
    weight: 3,
  },
  "staff-slow": {
    name: "鈍足の杖",
    category: "staff",
    power: 0,
    minDepth: 2,
    weight: 3,
  },
  "staff-seal": {
    name: "封印の杖",
    category: "staff",
    power: 0,
    minDepth: 3,
    weight: 2,
  },
  "staff-knock": {
    name: "吹き飛ばしの杖",
    category: "staff",
    power: 5,
    minDepth: 1,
    weight: 3,
  },
  "staff-bolt": {
    name: "いかずちの杖",
    category: "staff",
    power: 12,
    minDepth: 3,
    weight: 2,
  },
  arrow: {
    name: "木の矢",
    category: "arrow",
    power: 4,
    minDepth: 1,
    weight: 6,
  },
  /** 研ぐと、装備している武器と盾の傷みが消える（rules/wear） */
  whetstone: {
    name: "砥石",
    category: "tool",
    power: 0,
    minDepth: 1,
    weight: 6,
  },
  ...STARTER_ITEMS,
  ...GEAR_ITEMS,
};
