import { ITEM_DEFS } from "../item/defs.ts";
import { INVENTORY_LIMIT } from "../item/items.ts";
import type { Item } from "../item/types.ts";
import type { Bag, Equipment } from "./types.ts";

/*
 * 持ち物と装備（Bag）を書き換える関数。どれも Bag を受け取って次の Bag を返す純粋な関数で、
 * ログ・床の道具・お金は扱わない（それは呼び出し側の rules が書く）。
 * GameState は Bag を平らに合わせた型なので、そのまま渡して `{ ...state, ...next }` で戻せる
 */

/**
 * 持ち物と装備の 2 つだけの Bag。呼び出し側は GameState 全体を渡すので、渡された値を広げて返すと
 * ほかの項目の古い値まで返り、呼び出し側で広げたときに新しい値を上書きしてしまう。どの関数もこれで返す
 */
const bagOf = (inventory: readonly Item[], equipment: Equipment): Bag => ({
  inventory,
  equipment,
});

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
    bag.inventory.filter((i) => i.id !== id),
    unequip(bag.equipment, id),
  );

/** id の数（束の本数・杖の回数）を 1 減らす。0 になっても持ち物に残す */
export const decrementItem = (bag: Bag, id: number): Bag =>
  bagOf(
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
      bag.inventory.map((i) =>
        i.id === bundle.id
          ? { ...i, count: i.count + item.count, ...mergeUnpaid(i, item) }
          : i,
      ),
      bag.equipment,
    );
  if (bag.inventory.length >= INVENTORY_LIMIT) return undefined;
  return bagOf([...bag.inventory, item], bag.equipment);
};

/**
 * 上限を見ずに、持ち物の最後に足す。足元の道具を拾わずに使うあいだだけ持つときに使い、
 * 使い終わったら removeItem で戻す
 */
export const holdItem = (bag: Bag, item: Item): Bag =>
  bagOf([...bag.inventory, item], bag.equipment);

/** 同じ id の持ち物を item に入れ替える（傷み・錆び・研ぎ） */
export const replaceItem = (bag: Bag, item: Item): Bag =>
  bagOf(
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
  return bagOf(bag.inventory, {
    ...bag.equipment,
    [slot]: off ? undefined : item.id,
  });
};

/** 払っていない物の印をすべて外す（払った・払わずに出た・店がなくなった） */
export const clearUnpaid = (bag: Bag): Bag =>
  bagOf(
    bag.inventory.map(({ unpaid: _paid, ...item }) => item),
    bag.equipment,
  );
