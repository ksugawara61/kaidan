import {
  ALL_DIRS,
  add,
  DIRS,
  isWalkable,
  samePos,
} from "../../domain/grid/grid.ts";
import { ITEM_DEFS } from "../../domain/item/defs.ts";
import { INVENTORY_LIMIT } from "../../domain/item/items.ts";
import { displayName } from "../../domain/knowledge/knowledge.ts";
import type {
  FloorItem,
  GameState,
  Item,
  Pos,
} from "../../domain/state/types.ts";
import { withLog } from "../combat/combat.ts";
import { isStuck } from "../identify/identify.ts";
import { shelve } from "../shop/shop.ts";

/** 持ち物から 1 つ（束なら 1 本）減らす。なくなったら装備も外す。減らした 1 つを返す */
export const takeOne = (
  state: GameState,
  item: Item,
): { state: GameState; one: Item } => {
  const one = { ...item, count: 1 };
  if (item.count > 1) {
    const inventory = state.inventory.map((i) =>
      i.id === item.id ? { ...i, count: i.count - 1 } : i,
    );
    return { state: { ...state, inventory }, one };
  }
  const { weapon, shield } = state.equipment;
  return {
    state: {
      ...state,
      inventory: state.inventory.filter((i) => i.id !== item.id),
      equipment: {
        ...(weapon === item.id ? {} : { weapon }),
        ...(shield === item.id ? {} : { shield }),
      },
    },
    one,
  };
};

/** 持ち物に足す。矢は同じ種類の束にまとめる。いっぱいなら undefined */
const addToInventory = (
  inventory: readonly Item[],
  item: Item,
): Item[] | undefined => {
  const bundle =
    ITEM_DEFS[item.kind].category === "arrow"
      ? inventory.find((i) => i.kind === item.kind)
      : undefined;
  if (bundle)
    return inventory.map((i) =>
      i.id === bundle.id
        ? {
            ...i,
            count: i.count + item.count,
            ...(i.unpaid || item.unpaid
              ? { unpaid: (i.unpaid ?? 0) + (item.unpaid ?? 0) }
              : {}),
          }
        : i,
    );
  return inventory.length < INVENTORY_LIMIT ? [...inventory, item] : undefined;
};

/** 足元の道具。なければ undefined */
export const underfoot = (state: GameState): FloorItem | undefined =>
  state.items.find((f) => samePos(f.pos, state.player.pos));

/** 床の道具 here を拾う。持ち物がいっぱいなら乗っただけになる。店の売り物は払っていない物になる */
export const take = (state: GameState, here: FloorItem): GameState => {
  const item =
    here.price === undefined ? here.item : { ...here.item, unpaid: here.price };
  const inventory = addToInventory(state.inventory, item);
  const name = displayName(state.knowledge, here.item);
  const price = here.price === undefined ? "" : `（${here.price} ゴールド）`;
  if (!inventory)
    return {
      ...state,
      log: withLog(state.log, `${name}に乗った。持ち物がいっぱいだ。`),
    };
  return {
    ...state,
    inventory,
    items: state.items.filter((f) => f !== here),
    log: withLog(state.log, `${name}${price}を拾った。`),
  };
};

/** 足元に道具があれば拾う */
export const pickUp = (state: GameState): GameState => {
  const here = underfoot(state);
  return here ? take(state, here) : state;
};

/** pickup 行動。拾えたら手番を使う。足元に何もないか持ち物がいっぱいなら undefined（ログは残す） */
export const pickUpHere = (state: GameState): GameState | undefined => {
  const picked = pickUp(state);
  return picked.items.length < state.items.length ? picked : undefined;
};

/** 店の売り物と、売るために店に置いた物は、乗っただけでは拾わない */
const isOnSale = (f: FloorItem): boolean =>
  f.price !== undefined || f.selling !== undefined;

/**
 * 歩いて道具に乗った。ふつうの道具は拾い、店の売り物・売るために置いた物は
 * 足元にあると知らせるだけ（拾うのは pickup 行動）
 */
export const stepOnItem = (state: GameState): GameState => {
  const here = underfoot(state);
  if (!here || !isOnSale(here)) return pickUp(state);
  const name = displayName(state.knowledge, here.item);
  const line =
    here.price === undefined
      ? `${name}（売り場に置いた物）がある。`
      : `${name}（${here.price} ゴールド）が置いてある。`;
  return { ...state, log: withLog(state.log, line) };
};

/**
 * pos に道具を落とす。すでに道具があれば周りの空いた床に、どこもなければ消える。
 * 落ちた場所を返す（消えたら undefined）
 */
export const placeItem = (
  state: GameState,
  pos: Pos,
  item: Item,
): { state: GameState; at?: Pos } => {
  const free = (p: Pos) =>
    isWalkable(state.map, p) && !state.items.some((f) => samePos(f.pos, p));
  const at = [pos, ...ALL_DIRS.map((d) => add(pos, DIRS[d]))].find(free);
  if (!at) return { state };
  return {
    state: { ...state, items: [...state.items, { pos: at, item }] },
    at,
  };
};

/** 持ち物を足元に置く。足元にもう道具があれば置けない（手番を使わない） */
export const dropItem = (
  state: GameState,
  id: number,
): GameState | undefined => {
  const item = state.inventory.find((i) => i.id === id);
  const occupied = state.items.some((f) => samePos(f.pos, state.player.pos));
  if (!item || occupied || isStuck(state, item)) return undefined;
  const { weapon, shield } = state.equipment;
  return {
    ...state,
    inventory: state.inventory.filter((i) => i.id !== id),
    equipment: {
      ...(weapon === id ? {} : { weapon }),
      ...(shield === id ? {} : { shield }),
    },
    ...shelve(state, item),
  };
};
