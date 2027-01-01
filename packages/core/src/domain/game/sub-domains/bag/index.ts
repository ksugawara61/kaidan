import {
  GEAR_DEFS,
  type GearDef,
  isGearKind,
} from "../../../shared/gear/index.ts";
import { ITEM_DEFS } from "../../shared/item/defs.ts";
import { INVENTORY_LIMIT } from "../../shared/item/index.ts";
import type { Item } from "../../shared/item/types.ts";
import type { Bag, Equipment } from "./types.ts";

/*
 * 持ち物と装備（Bag）を書き換える関数。どれも Bag を受け取って次の Bag を返す純粋な関数で、
 * ログ・床の道具は扱わない（それは呼び出し側の rules が書く）。
 * 呼び出し側は state.bag を渡し、`{ ...state, bag: next }` で戻す
 */

/** 持ち物と装備を入れ替えた Bag。お金と素材はそのまま */
const bagOf = (
  bag: Bag,
  inventory: readonly Item[],
  equipment: Equipment,
): Bag => ({ ...bag, inventory, equipment });

/** id の装備を外した装備。どちらの枠にもなければそのまま */
const unequip = (equipment: Equipment, id: number): Equipment => {
  const { weapon, shield } = equipment;
  if (weapon !== id && shield !== id) return equipment;
  return {
    ...(weapon === id ? {} : { weapon }),
    ...(shield === id ? {} : { shield }),
  };
};

/** 持ち物から id をなくす。装備していたら外す */
export const removeItem = (bag: Bag, id: number): Bag =>
  bagOf(
    bag,
    bag.inventory.filter((i) => i.id !== id),
    unequip(bag.equipment, id),
  );

/** id の数（束の本数・杖の回数）を 1 減らす。0 になっても持ち物に残す */
export const decrementItem = (bag: Bag, id: number): Bag =>
  bagOf(
    bag,
    bag.inventory.map((i) => (i.id === id ? { ...i, count: i.count - 1 } : i)),
    bag.equipment,
  );

/** 1 つ（束なら 1 本）減らす。最後の 1 つなら持ち物からなくし、装備も外す */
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
    return bagOf(
      bag,
      bag.inventory.map((i) =>
        i.id === bundle.id
          ? { ...i, count: i.count + item.count, ...mergeUnpaid(i, item) }
          : i,
      ),
      bag.equipment,
    );
  if (bag.inventory.length >= INVENTORY_LIMIT) return undefined;
  return bagOf(bag, [...bag.inventory, item], bag.equipment);
};

/**
 * 上限を見ずに、持ち物の最後に足す。足元の道具を拾わずに使うあいだだけ持つときに使い、
 * 使い終わったら removeItem で戻す
 */
export const holdItem = (bag: Bag, item: Item): Bag =>
  bagOf(bag, [...bag.inventory, item], bag.equipment);

/** 同じ id の持ち物を item に入れ替える（傷み・錆び・研ぎ） */
export const replaceItem = (bag: Bag, item: Item): Bag =>
  bagOf(
    bag,
    bag.inventory.map((i) => (i.id === item.id ? item : i)),
    bag.equipment,
  );

/** 武器・盾の枠 */
export const slotOf = (item: Item): "weapon" | "shield" =>
  ITEM_DEFS[item.kind].category === "weapon" ? "weapon" : "shield";

/** item を装備する。もう装備していれば外す */
export const toggleEquip = (bag: Bag, item: Item): Bag => {
  const slot = slotOf(item);
  const off = bag.equipment[slot] === item.id;
  return bagOf(bag, bag.inventory, {
    ...bag.equipment,
    [slot]: off ? undefined : item.id,
  });
};

/** 払っていない物の印をすべて外す（払った・払わずに出た・店がなくなった） */
export const clearUnpaid = (bag: Bag): Bag =>
  bagOf(
    bag,
    bag.inventory.map(({ unpaid: _paid, ...item }) => item),
    bag.equipment,
  );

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

/** 装備している工房の装備（持ち物の id から）。工房の装備でなければ undefined */
export const equippedGear = (
  inventory: readonly Item[],
  id: number | undefined,
): GearDef | undefined => {
  const kind = inventory.find((i) => i.id === id)?.kind;
  return kind && isGearKind(kind) ? GEAR_DEFS[kind] : undefined;
};

/** id の持ち物を装備しているか */
export const isEquipped = (equipment: Equipment, id: number): boolean =>
  equipment.weapon === id || equipment.shield === id;
