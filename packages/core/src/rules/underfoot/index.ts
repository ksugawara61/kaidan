import { ITEM_DEFS } from "../../domain/game/shared/item/defs.ts";
import {
  holdItem,
  removeItem,
} from "../../domain/game/sub-domains/bag/index.ts";
import { displayName } from "../../domain/game/sub-domains/knowledge/index.ts";
import type { GameState } from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { dropItem, take, underfoot } from "../inventory/index.ts";
import { isUnpaid } from "../shop/index.ts";

/** 持ち物か足元の道具を使う・投げる処理。手番を使わなければ undefined */
type ItemFn = (state: GameState, rng: Rng, id: number) => GameState | undefined;

/**
 * 持ち物の id と足元の道具を入れ替える。持ち物は足元に置き（店の中なら売り場か棚へ）、
 * 足元の道具を拾う（店の売り物なら払っていない物になる）。
 * * 足元に何もない・持っていないときは undefined
 */
export const swapItem = (
  state: GameState,
  id: number,
): GameState | undefined => {
  const here = underfoot(state);
  const item = state.bag.inventory.find((i) => i.id === id);
  if (!here || !item) return undefined;
  const cleared = {
    ...state,
    floor: {
      ...state.floor,
      items: state.floor.items.filter((f) => f !== here),
    },
  };
  const dropped = dropItem(cleared, id);
  return dropped && take(dropped, here);
};

/**
 * 持ち物になければ、足元の道具を拾わずに使う・投げる。いったん持ち物に入れて fn に渡し、
 * 使い切らずに残った分（杖・矢の束など）は同じ場所に同じ値段のまま戻す
 */
export const fromUnderfoot =
  (fn: ItemFn): ItemFn =>
  (state, rng, id) => {
    const here = underfoot(state);
    if (state.bag.inventory.some((i) => i.id === id) || here?.item.id !== id)
      return fn(state, rng, id);
    const acted = fn(
      {
        ...state,
        bag: holdItem(state.bag, here.item),
        floor: {
          ...state.floor,
          items: state.floor.items.filter((f) => f !== here),
        },
      },
      rng,
      id,
    );
    const rest = acted?.bag.inventory.find((i) => i.id === id);
    if (!acted || !rest) return acted;
    return {
      ...acted,
      bag: removeItem(acted.bag, id),
      floor: {
        ...acted.floor,
        items: [...acted.floor.items, { ...here, item: rest }],
      },
    };
  };

/**
 * 使う・投げる前の確かめ。払っていない物（持ち物でも足元の売り物でも）は使えず、
 * 足元の武器・盾は拾わないと装備できない。断るならその言葉、できるなら undefined
 */
export const refuseUse = (
  state: GameState,
  action: { type: "use" | "throw"; item: number },
): string | undefined => {
  const here = underfoot(state);
  const foot = here?.item.id === action.item ? here : undefined;
  if (isUnpaid(state, action.item) || foot?.price !== undefined)
    return "まだ払っていない。";
  if (!foot || action.type !== "use") return undefined;
  const category = ITEM_DEFS[foot.item.kind].category;
  if (category === "weapon" || category === "shield")
    return `${displayName(state.knowledge, foot.item)}は拾わないと装備できない。`;
  return undefined;
};
