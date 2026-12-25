import type { Rng } from "../rng/rng.ts";
import type { Equipment, Item, ItemKind } from "../state/types.ts";

/** 道具の分類。使ったときの動詞と、持ち物の画面での並びを決める */
export type ItemCategory =
  | "food"
  | "potion"
  | "tablet"
  | "arrow"
  | "weapon"
  | "shield";

export type ItemDef = {
  readonly name: string;
  readonly category: ItemCategory;
  /** 食べ物: 満腹度の回復。薬: 体力の回復。武器・盾: 攻撃・防御の上乗せ。矢: 当たったときの強さ */
  readonly power: number;
  /** この深さから落ちている */
  readonly minDepth: number;
  /** 落ちている道具を選ぶときの重み */
  readonly weight: number;
};

export const ITEM_DEFS: Readonly<Record<ItemKind, ItemDef>> = {
  bread: { name: "パン", category: "food", power: 50, minDepth: 1, weight: 10 },
  "big-bread": {
    name: "大きなパン",
    category: "food",
    power: 100,
    minDepth: 3,
    weight: 3,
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
  arrow: {
    name: "木の矢",
    category: "arrow",
    power: 4,
    minDepth: 1,
    weight: 6,
  },
  dagger: {
    name: "短剣",
    category: "weapon",
    power: 2,
    minDepth: 1,
    weight: 4,
  },
  sword: { name: "剣", category: "weapon", power: 4, minDepth: 3, weight: 3 },
  axe: { name: "斧", category: "weapon", power: 7, minDepth: 6, weight: 2 },
  "wood-shield": {
    name: "木の盾",
    category: "shield",
    power: 2,
    minDepth: 1,
    weight: 4,
  },
  "iron-shield": {
    name: "鉄の盾",
    category: "shield",
    power: 4,
    minDepth: 4,
    weight: 3,
  },
};

/** 持てる道具の数（矢の束は 1 つと数える） */
export const INVENTORY_LIMIT = 20;
/** 1 つの階に落ちている道具の数 */
export const ITEMS_PER_FLOOR = { min: 3, max: 6 } as const;
/** 矢の束の本数 */
export const ARROW_BUNDLE = { min: 5, max: 12 } as const;

/** 道具の名前。束は本数、武器・盾は +値も付ける */
export const itemName = (item: Item): string => {
  const def = ITEM_DEFS[item.kind];
  if (def.category === "arrow") return `${def.name} ${item.count} 本`;
  const equip = def.category === "weapon" || def.category === "shield";
  if (!equip || item.plus === 0) return def.name;
  return `${def.name}${item.plus > 0 ? "+" : ""}${item.plus}`;
};

const VERBS: Readonly<Record<ItemCategory, string>> = {
  food: "食べる",
  potion: "飲む",
  tablet: "読む",
  arrow: "撃つ",
  weapon: "装備する",
  shield: "装備する",
};

/** 持ち物の画面に出す 1 行。verb は「使う」の代わりに出す動詞 */
export type ItemSummary = {
  readonly id: number;
  readonly name: string;
  readonly verb: string;
  readonly equipped: boolean;
};

/** 持ち物の 1 つを、名前・使うときの動詞・装備しているかにまとめる */
export const summarizeItem = (
  item: Item,
  equipment: Equipment,
): ItemSummary => {
  const equipped = equipment.weapon === item.id || equipment.shield === item.id;
  const verb = equipped ? "外す" : VERBS[ITEM_DEFS[item.kind].category];
  return { id: item.id, name: itemName(item), verb, equipped };
};

/** 深さ depth に落ちている道具の種類を、重みに従って 1 つ選ぶ */
export const pickItemKind = (rng: Rng, depth: number): ItemKind => {
  const kinds = (Object.keys(ITEM_DEFS) as ItemKind[]).filter(
    (k) => ITEM_DEFS[k].minDepth <= depth,
  );
  const total = kinds.reduce((sum, k) => sum + ITEM_DEFS[k].weight, 0);
  let roll = rng.int(1, total);
  for (const kind of kinds) {
    roll -= ITEM_DEFS[kind].weight;
    if (roll <= 0) return kind;
  }
  return "bread";
};

/** 新しく落ちている道具を作る。矢は束、武器・盾は -1〜+2 の上乗せ付き */
export const createItem = (rng: Rng, id: number, kind: ItemKind): Item => {
  const { category } = ITEM_DEFS[kind];
  const count =
    category === "arrow" ? rng.int(ARROW_BUNDLE.min, ARROW_BUNDLE.max) : 1;
  const plus =
    category === "weapon" || category === "shield" ? rng.int(-1, 2) : 0;
  return { id, kind, count, plus };
};

/** 装備している武器・盾による攻撃・防御の上乗せ */
export const equipmentBonus = (
  inventory: readonly Item[],
  equipment: Equipment,
): { atk: number; def: number } => {
  const bonus = (id: number | undefined) => {
    const item = inventory.find((i) => i.id === id);
    return item ? ITEM_DEFS[item.kind].power + item.plus : 0;
  };
  return { atk: bonus(equipment.weapon), def: bonus(equipment.shield) };
};
