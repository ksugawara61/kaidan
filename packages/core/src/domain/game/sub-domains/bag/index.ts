import { ITEM_DEFS } from "#game/shared/item/defs.ts";
import { INVENTORY_LIMIT } from "#game/shared/item/index.ts";
import type { Item } from "#game/shared/item/types.ts";
import { GEAR_DEFS, type GearDef, isGearKind } from "#shared/gear/index.ts";
import type { Bag, Equipment, GearSlot } from "./types.ts";

/*
 * 持ち物と装備（Bag）を書き換える関数。装備は持ち物とは別の枠で、持ち物の関数は装備に触らない。
 * どれも Bag を受け取って次の Bag を返す純粋な関数で、ログ・床の道具は扱わない（それは呼び出し側の rules が書く）。
 * 呼び出し側は state.bag を渡し、`{ ...state, bag: next }` で戻す
 */

/** 持ち物を入れ替えた Bag。装備・お金・素材はそのまま */
const withInventory = (bag: Bag, inventory: readonly Item[]): Bag => ({
  ...bag,
  inventory,
});

/** 持ち物から id をなくす（装備の枠は見ない） */
export const removeItem = (bag: Bag, id: number): Bag =>
  withInventory(
    bag,
    bag.inventory.filter((i) => i.id !== id),
  );

/** id の数（束の本数・杖の回数）を 1 減らす。0 になっても持ち物に残す */
export const decrementItem = (bag: Bag, id: number): Bag =>
  withInventory(
    bag,
    bag.inventory.map((i) => (i.id === id ? { ...i, count: i.count - 1 } : i)),
  );

/** 1 つ（束なら 1 本）減らす。最後の 1 つなら持ち物からなくす */
export const spendOne = (bag: Bag, item: Item): Bag =>
  item.count > 1 ? decrementItem(bag, item.id) : removeItem(bag, item.id);

/** 束ねるときの払っていない代金。どちらかに付いていれば足し、どちらにもなければ印を付けない */
const mergeUnpaid = (a: Item, b: Item): Partial<Item> =>
  a.unpaid || b.unpaid ? { unpaid: (a.unpaid ?? 0) + (b.unpaid ?? 0) } : {};

/** 持ち物に足す。矢は同じ種類の束にまとめる。いっぱいなら undefined */
export const addItem = (bag: Bag, item: Item): Bag | undefined => {
  const bundle =
    ITEM_DEFS[item.kind].category === "arrow"
      ? bag.inventory.find((i) => i.kind === item.kind)
      : undefined;
  if (bundle)
    return withInventory(
      bag,
      bag.inventory.map((i) =>
        i.id === bundle.id
          ? { ...i, count: i.count + item.count, ...mergeUnpaid(i, item) }
          : i,
      ),
    );
  if (bag.inventory.length >= INVENTORY_LIMIT) return undefined;
  return withInventory(bag, [...bag.inventory, item]);
};

/**
 * 上限を見ずに、持ち物の最後に足す。足元の道具を拾わずに使うあいだだけ持つときに使い、
 * 使い終わったら removeItem で戻す
 */
export const holdItem = (bag: Bag, item: Item): Bag =>
  withInventory(bag, [...bag.inventory, item]);

/** slot の装備を item に入れ替える（傷み・錆び・研ぎ） */
export const replaceGear = (bag: Bag, slot: GearSlot, item: Item): Bag => ({
  ...bag,
  equipment: { ...bag.equipment, [slot]: item },
});

/** 武器・盾の枠 */
export const slotOf = (item: Item): GearSlot =>
  ITEM_DEFS[item.kind].category === "weapon" ? "weapon" : "shield";

/** 装備している武器・盾（枠が空なら入らない）。並びは武器・盾 */
export const equippedItems = (equipment: Equipment): Item[] =>
  [equipment.weapon, equipment.shield].filter(
    (i): i is Item => i !== undefined,
  );

/** 払っていない物の印をすべて外す（払った・払わずに出た・店がなくなった） */
export const clearUnpaid = (bag: Bag): Bag =>
  withInventory(
    bag,
    bag.inventory.map(({ unpaid: _paid, ...item }) => item),
  );

/** 装備 1 つの今の強さ（傷んで下がった分を引く）。枠が空なら 0 */
const strengthOf = (item: Item | undefined): number =>
  item ? ITEM_DEFS[item.kind].power + item.plus : 0;

/** 装備している武器・盾による攻撃・防御の上乗せ */
export const equipmentBonus = (
  equipment: Equipment,
): { atk: number; def: number } => ({
  atk: strengthOf(equipment.weapon),
  def: strengthOf(equipment.shield),
});

/** 装備している工房の装備。枠が空か工房の装備でなければ undefined */
export const equippedGear = (item: Item | undefined): GearDef | undefined =>
  item && isGearKind(item.kind) ? GEAR_DEFS[item.kind] : undefined;
