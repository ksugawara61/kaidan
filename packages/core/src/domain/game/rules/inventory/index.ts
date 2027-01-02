import {
  ALL_DIRS,
  add,
  DIRS,
  isWalkable,
  samePos,
} from "#game/shared/grid/index.ts";
import { addItem, removeItem, spendOne } from "#game/sub-domains/bag/index.ts";
import { shelve } from "#game/sub-domains/floor/sub-domains/shop/rules/index.ts";
import { displayName, sortRank } from "#game/sub-domains/knowledge/index.ts";
import type { FloorItem, GameState, Item, Pos } from "#game/types.ts";
import { withLog } from "../shared/index.ts";

/** 持ち物から 1 つ（束なら 1 本）減らす。なくなったら装備も外す。減らした 1 つを返す */
export const takeOne = (
  state: GameState,
  item: Item,
): { state: GameState; one: Item } => {
  return {
    state: { ...state, bag: spendOne(state.bag, item) },
    one: { ...item, count: 1 },
  };
};

/** 足元の道具。なければ undefined */
export const underfoot = (state: GameState): FloorItem | undefined =>
  state.floor.items.find((f) => samePos(f.pos, state.hero.player.pos));

/** 床の道具 here を拾う。持ち物がいっぱいなら乗っただけになる。店の売り物は払っていない物になる */
export const take = (state: GameState, here: FloorItem): GameState => {
  const item =
    here.price === undefined ? here.item : { ...here.item, unpaid: here.price };
  const bag = addItem(state.bag, item);
  const name = displayName(state.knowledge, here.item);
  const price = here.price === undefined ? "" : `（${here.price} ゴールド）`;
  if (!bag)
    return {
      ...state,
      log: withLog(state.log, `${name}に乗った。持ち物がいっぱいだ。`),
    };
  return {
    ...state,
    bag,
    floor: {
      ...state.floor,
      items: state.floor.items.filter((f) => f !== here),
    },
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
  return picked.floor.items.length < state.floor.items.length
    ? picked
    : undefined;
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
    isWalkable(state.floor.map, p) &&
    !state.floor.items.some((f) => samePos(f.pos, p));
  const at = [pos, ...ALL_DIRS.map((d) => add(pos, DIRS[d]))].find(free);
  if (!at) return { state };
  return {
    state: {
      ...state,
      floor: {
        ...state.floor,
        items: [...state.floor.items, { pos: at, item }],
      },
    },
    at,
  };
};

/** 持ち物を足元に置く。足元にもう道具があれば置けない（手番を使わない） */
export const dropItem = (
  state: GameState,
  id: number,
): GameState | undefined => {
  const item = state.bag.inventory.find((i) => i.id === id);
  const occupied = state.floor.items.some((f) =>
    samePos(f.pos, state.hero.player.pos),
  );
  if (!item || occupied) return undefined;
  return shelve({ ...state, bag: removeItem(state.bag, id) }, item);
};

/**
 * 持ち物を種類ごとに並べ替える（手番を使わない）。分類（食べ物・薬・石板・杖・矢・砥石）ごとにまとめ、
 * 同じ種類は隣に並ぶ。同じ順位どうしは今の並びのまま。並べたあとに拾った物は今までどおり最後に付く
 */
export const sortInventory = (state: GameState): GameState => {
  const ranked = state.bag.inventory.map((item, at) => ({
    item,
    at,
    rank: sortRank(state.knowledge, item),
  }));
  ranked.sort((a, b) => a.rank - b.rank || a.at - b.at);
  const inventory = ranked.map((r) => r.item);
  if (inventory.every((item, i) => item === state.bag.inventory[i]))
    return state;
  return { ...state, bag: { ...state.bag, inventory } };
};
