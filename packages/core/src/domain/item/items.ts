import type { Rng } from "../rng/rng.ts";
import type { Equipment, Item, ItemKind } from "../state/types.ts";
import { ITEM_DEFS } from "./defs.ts";

/** 持てる道具の数（矢の束は 1 つと数える） */
export const INVENTORY_LIMIT = 20;
/** 1 つの階に落ちている道具の数 */
export const ITEMS_PER_FLOOR = { min: 3, max: 6 } as const;
/** 杖を振れる回数 */
export const STAFF_CHARGES = { min: 3, max: 6 } as const;
/** 矢の束の本数 */
export const ARROW_BUNDLE = { min: 5, max: 12 } as const;

/** 道具の名前。束は本数、武器・盾は +値も付ける */
export const itemName = (item: Item): string => {
  const def = ITEM_DEFS[item.kind];
  if (def.category === "arrow") return `${def.name} ${item.count} 本`;
  if (def.category === "staff") return `${def.name}［${item.count}］`;
  const equip = def.category === "weapon" || def.category === "shield";
  if (!equip || item.plus === 0) return def.name;
  return `${def.name}${item.plus > 0 ? "+" : ""}${item.plus}`;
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

/** 武器・盾が呪われている確率（%）。呪われたものは -1〜-3 */
export const CURSE_PERCENT = 15;

/** 武器・盾か */
export const isGear = (kind: ItemKind): boolean => {
  const { category } = ITEM_DEFS[kind];
  return category === "weapon" || category === "shield";
};

/** 新しく落ちている道具を作る。矢は束、武器・盾は -1〜+2 の上乗せ付きで、まれに呪われている */
export const createItem = (rng: Rng, id: number, kind: ItemKind): Item => {
  const { category } = ITEM_DEFS[kind];
  if (category === "arrow")
    return {
      id,
      kind,
      count: rng.int(ARROW_BUNDLE.min, ARROW_BUNDLE.max),
      plus: 0,
    };
  if (category === "staff")
    return {
      id,
      kind,
      count: rng.int(STAFF_CHARGES.min, STAFF_CHARGES.max),
      plus: 0,
    };
  if (!isGear(kind)) return { id, kind, count: 1, plus: 0 };
  const cursed = rng.int(1, 100) <= CURSE_PERCENT;
  const plus = cursed ? rng.int(-3, -1) : rng.int(-1, 2);
  return { id, kind, count: 1, plus, cursed, known: false };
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
