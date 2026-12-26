import { samePos } from "../../domain/grid/grid.ts";
import { displayName } from "../../domain/knowledge/knowledge.ts";
import { priceOf, sellPriceOf } from "../../domain/shop/shop.ts";
import type { Enemy, GameState, Item, Pos } from "../../domain/state/types.ts";
import { roomAt } from "../../systems/fov/vision.ts";
import { withLog } from "../combat/combat.ts";

/** 足元のお金を拾う */
export const collectGold = (state: GameState): GameState => {
  const pile = state.goldPiles.find((p) => samePos(p.pos, state.player.pos));
  if (!pile) return state;
  return {
    ...state,
    gold: state.gold + pile.amount,
    goldPiles: state.goldPiles.filter((p) => p !== pile),
    log: withLog(state.log, `${pile.amount} ゴールド拾った。`),
  };
};

/** 店主を怒らせる。怒った店主は追いかけてくる */
export const angerKeeper = (state: GameState, line: string): GameState =>
  state.shop && !state.shop.angry
    ? {
        ...state,
        shop: { ...state.shop, angry: true },
        log: withLog(state.log, line),
      }
    : state;

/** 払っていない物の代金の合計 */
const owedOf = (state: GameState): number =>
  state.inventory.reduce((sum, i) => sum + (i.unpaid ?? 0), 0);

/** 売るために置いた物の買い取り値の合計 */
const salesOf = (state: GameState): number =>
  state.items.reduce((sum, f) => sum + (f.selling ?? 0), 0);

/** 売るために置いた物の印を外す。売れたなら店の売り物にする */
const closeSales = (state: GameState, sold: boolean): GameState["items"] =>
  state.items.map(({ selling, ...f }) =>
    selling === undefined ? f : sold ? { ...f, price: priceOf(f.item) } : f,
  );

/**
 * 店とお金のやり取りをする。置いた物の買い取り値を受け取り、払っていない物の代金を払う。
 * 足りなければ何もせず undefined
 */
const checkout = (state: GameState): GameState | undefined => {
  const owed = owedOf(state);
  const sales = salesOf(state);
  if (state.gold + sales < owed) return undefined;
  const lines = [
    ...(sales > 0 ? [`${sales} ゴールドで売れた。`] : []),
    ...(owed > 0 ? [`${owed} ゴールド払った。`] : []),
  ];
  return {
    ...state,
    inventory: state.inventory.map(({ unpaid: _paid, ...item }) => item),
    items: closeSales(state, true),
    gold: state.gold + sales - owed,
    log: withLog(state.log, ...lines),
  };
};

/**
 * 店の部屋を出たら精算する。置いた物を売り、払っていない物の代金を払う。
 * 足りなければ持ち逃げになり、店主が怒る（置いた物は売れずに自分の物のまま残る）
 */
export const settleShop = (state: GameState): GameState => {
  const room = state.shop && state.rooms[state.shop.room];
  const pending = owedOf(state) > 0 || salesOf(state) > 0;
  if (!room || !pending || roomAt([room], state.player.pos)) return state;
  const unsold = {
    ...state,
    inventory: state.inventory.map(({ unpaid: _paid, ...item }) => item),
    items: closeSales(state, false),
  };
  // 怒らせたあとに持ち出した物は、もう盗んだ物
  if (state.shop?.angry) return unsold;
  return checkout(state) ?? angerKeeper(unsold, "店主「泥棒だ！」");
};

/** 店主が怒っていなければ、店主は動かない */
export const isCalmKeeper = (state: GameState, enemy: Enemy): boolean =>
  state.shop?.keeper === enemy.id && !state.shop.angry;

/**
 * 店主に話しかける。払っていない物や売るために置いた物があればその場で精算し、
 * お金が足りなければ代金を言う
 */
export const greet = (state: GameState): GameState => {
  const owed = owedOf(state);
  if (owed === 0 && salesOf(state) === 0) {
    const line =
      "店主「いらっしゃい。品物は拾ってから、私に話しかけるか店を出るときにお代をいただきます」";
    return { ...state, log: withLog(state.log, line) };
  }
  const paid = checkout(state);
  if (paid) return { ...paid, log: withLog(paid.log, "店主「毎度あり」") };
  const line = `店主「お代は ${owed} ゴールドです。お金が足りませんよ」`;
  return { ...state, log: withLog(state.log, line) };
};

/** 払っていない物は使えない・投げられない */
export const isUnpaid = (state: GameState, id: number): boolean =>
  state.inventory.some((i) => i.id === id && i.unpaid !== undefined);

/** 店が開いていて、pos がその部屋の中か */
const inOpenShop = (state: GameState, pos: Pos): boolean => {
  const room = state.shop && !state.shop.angry && state.rooms[state.shop.room];
  return !!room && roomAt([room], pos) !== undefined;
};

/**
 * 足元に道具を置く。開いている店の中なら、払っていない物は売り物に戻し、
 * 自分の物は売り場に置く（お金は店を出るときか店主に話しかけたときに受け取る）
 */
export const shelve = (
  state: GameState,
  dropped: Item,
): Pick<GameState, "items" | "log"> => {
  const pos = state.player.pos;
  const { unpaid, ...item } = dropped;
  const name = displayName(state.knowledge, item);
  if (!inOpenShop(state, pos))
    return {
      items: [...state.items, { pos, item }],
      log: withLog(state.log, `${name}を置いた。`),
    };
  if (unpaid !== undefined)
    return {
      items: [...state.items, { pos, item, price: unpaid }],
      log: withLog(state.log, `${name}を棚に戻した。`),
    };
  const selling = sellPriceOf(item);
  return {
    items: [...state.items, { pos, item, selling }],
    log: withLog(
      state.log,
      `${name}を売り場に置いた。店を出るときに ${selling} ゴールドで買い取られる。`,
    ),
  };
};

/** 店主が倒れたら店はなくなり、売り物も払っていない物もただになる */
const closeShop = (state: GameState): GameState => {
  const { shop: _closed, ...rest } = state;
  return {
    ...rest,
    items: state.items.map(({ price: _free, selling: _mine, ...f }) => f),
    inventory: state.inventory.map(({ unpaid: _free, ...i }) => i),
  };
};

/**
 * 手番のあと店を見張る。店主が傷つけば怒り、倒れれば店はなくなる。
 * 払っていない物を持って店を出れば精算する
 */
export const watchShop = (state: GameState): GameState => {
  if (!state.shop) return state;
  const keeperId = state.shop.keeper;
  const keeper = state.enemies.find((e) => e.id === keeperId);
  if (!keeper) return closeShop(state);
  const hurt =
    keeper.hp < keeper.maxHp
      ? angerKeeper(state, "店主「よくもやったな！」")
      : state;
  return settleShop(hurt);
};
