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

/**
 * 払っていない物を持って店の部屋を出たら精算する。お金が足りれば払い、
 * 足りなければ持ち逃げになり、店主が怒る
 */
export const settleShop = (state: GameState): GameState => {
  const room = state.shop && state.rooms[state.shop.room];
  const owed = state.inventory.reduce((sum, i) => sum + (i.unpaid ?? 0), 0);
  if (!room || owed === 0 || roomAt([room], state.player.pos)) return state;
  const inventory = state.inventory.map(({ unpaid: _paid, ...item }) => item);
  // 怒らせたあとに持ち出した物は、もう盗んだ物
  if (state.shop?.angry) return { ...state, inventory };
  if (state.gold < owed)
    return angerKeeper({ ...state, inventory }, "店主「泥棒だ！」");
  return {
    ...state,
    inventory,
    gold: state.gold - owed,
    log: withLog(state.log, `${owed} ゴールド払った。`),
  };
};

/** 店主が怒っていなければ、店主は動かない */
export const isCalmKeeper = (state: GameState, enemy: Enemy): boolean =>
  state.shop?.keeper === enemy.id && !state.shop.angry;

/** 店主に話しかける。払っていない物があれば代金を言う */
export const greet = (state: GameState): GameState => {
  const owed = state.inventory.reduce((sum, i) => sum + (i.unpaid ?? 0), 0);
  const line =
    owed > 0
      ? `店主「お代は ${owed} ゴールドです。店を出るときにいただきます」`
      : "店主「いらっしゃい。拾った物は店を出るときにお代をいただきます」";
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
 * 自分の物は売って半値のお金を受け取る
 */
export const shelve = (
  state: GameState,
  dropped: Item,
): Pick<GameState, "items" | "gold" | "log"> => {
  const pos = state.player.pos;
  const { unpaid, ...item } = dropped;
  const name = displayName(state.knowledge, item);
  if (!inOpenShop(state, pos))
    return {
      items: [...state.items, { pos, item }],
      gold: state.gold,
      log: withLog(state.log, `${name}を置いた。`),
    };
  const sold = unpaid === undefined ? sellPriceOf(item) : 0;
  const price = unpaid ?? priceOf(item);
  return {
    items: [...state.items, { pos, item, price }],
    gold: state.gold + sold,
    log: withLog(
      state.log,
      sold > 0
        ? `${name}を ${sold} ゴールドで売った。`
        : `${name}を棚に戻した。`,
    ),
  };
};

/** 店主が倒れたら店はなくなり、売り物も払っていない物もただになる */
const closeShop = (state: GameState): GameState => {
  const { shop: _closed, ...rest } = state;
  return {
    ...rest,
    items: state.items.map(({ price: _free, ...f }) => f),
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
