import { samePos } from "../../domain/game/shared/grid/index.ts";
import { clearUnpaid } from "../../domain/game/sub-domains/bag/index.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import {
  priceOf,
  sellPriceOf,
} from "../../domain/game/sub-domains/floor/sub-domains/shop/index.ts";
import { displayName } from "../../domain/game/sub-domains/knowledge/index.ts";
import type {
  Floor,
  FloorItem,
  GameState,
  Item,
  Pos,
} from "../../domain/game/types.ts";
import { isGearKind } from "../../domain/shared/gear/index.ts";
import { roomAt } from "../../systems/fov/vision.ts";
import { withLog } from "../shared/index.ts";

/** 足元のお金を拾う */
export const collectGold = (state: GameState): GameState => {
  const pile = state.floor.goldPiles.find((p) =>
    samePos(p.pos, state.hero.player.pos),
  );
  if (!pile) return state;
  return {
    ...state,
    bag: { ...state.bag, gold: state.bag.gold + pile.amount },
    floor: {
      ...state.floor,
      goldPiles: state.floor.goldPiles.filter((p) => p !== pile),
    },
    log: withLog(state.log, `${pile.amount} ゴールド拾った。`),
  };
};

/** 店主を怒らせる。怒った店主は追いかけてくる */
export const angerKeeper = (state: GameState, line: string): GameState =>
  state.floor.shop && !state.floor.shop.angry
    ? {
        ...state,
        floor: { ...state.floor, shop: { ...state.floor.shop, angry: true } },
        log: withLog(state.log, line),
      }
    : state;

/** 払っていない物の代金の合計 */
export const owedOf = (state: GameState): number =>
  state.bag.inventory.reduce((sum, i) => sum + (i.unpaid ?? 0), 0);

/** 売るために置いた物の買い取り値の合計 */
export const salesOf = (state: GameState): number =>
  state.floor.items.reduce((sum, f) => sum + (f.selling ?? 0), 0);

/** 売るために置いた物の印を外す。売れたなら店の売り物にする */
const closeSales = (state: GameState, sold: boolean): Floor["items"] =>
  state.floor.items.map(({ selling, ...f }) =>
    selling === undefined ? f : sold ? { ...f, price: priceOf(f.item) } : f,
  );

/**
 * 店とお金のやり取りをする。置いた物の買い取り値を受け取り、払っていない物の代金を払う。
 * 足りなければ何もせず undefined
 */
export const checkout = (state: GameState): GameState | undefined => {
  const owed = owedOf(state);
  const sales = salesOf(state);
  if (state.bag.gold + sales < owed) return undefined;
  const lines = [
    ...(sales > 0 ? [`${sales} ゴールドで売れた。`] : []),
    ...(owed > 0 ? [`${owed} ゴールド払った。`] : []),
  ];
  return {
    ...state,
    bag: {
      ...state.bag,
      ...clearUnpaid(state.bag),
      gold: state.bag.gold + sales - owed,
    },
    floor: { ...state.floor, items: closeSales(state, true) },
    log: withLog(state.log, ...lines),
  };
};

/** 店が開いていて（店主が怒っていない）、pos が風呂敷の上か */
export const onOpenMat = (state: GameState, pos: Pos): boolean =>
  !!state.floor.shop &&
  !state.floor.shop.angry &&
  roomAt([state.floor.shop.mat], pos) !== undefined;

/** 精算することがある（払っていない物か、売るために置いた物がある） */
export const pending = (state: GameState): boolean =>
  owedOf(state) > 0 || salesOf(state) > 0;

/** 払わずに出る。払っていない物と置いた物の印を外す（置いた物は売れずに自分の物のまま残る） */
const walkOut = (state: GameState): GameState => ({
  ...state,
  bag: clearUnpaid(state.bag),
  floor: { ...state.floor, items: closeSales(state, false) },
});

/** 払っていない物を持ち出した。店主が怒る（置いた物だけなら売らずに出るだけ） */
export const runOff = (state: GameState): GameState =>
  owedOf(state) > 0
    ? angerKeeper(walkOut(state), "店主「泥棒だ！」")
    : walkOut(state);

/**
 * 歩かずに（罠で飛ばされた・よろけたなど）風呂敷の外へ出たら精算する。置いた物を売り、払っていない物の代金を払う。
 * 足りなければ持ち逃げになり、店主が怒る。歩いて出るときは先に店主が確かめる（promptLeave）
 */
export const settleShop = (state: GameState): GameState => {
  const mat = state.floor.shop?.mat;
  if (!mat || !pending(state) || roomAt([mat], state.hero.player.pos))
    return state;
  // 怒らせたあとに持ち出した物は、もう盗んだ物
  if (state.floor.shop?.angry) return walkOut(state);
  return checkout(state) ?? runOff(state);
};

/** 店主が怒っていなければ、店主は動かない */
export const isCalmKeeper = (state: GameState, enemy: Enemy): boolean =>
  state.floor.shop?.keeper === enemy.id && !state.floor.shop.angry;

/**
 * 店主に話しかける。払っていない物や売るために置いた物があればその場で精算し、
 * お金が足りなければ代金を言う
 */
export const greet = (state: GameState): GameState => {
  const owed = owedOf(state);
  if (owed === 0 && salesOf(state) === 0) {
    const line =
      "店主「いらっしゃい。風呂敷の品物は拾ってから、私に話しかけるか風呂敷を出るときにお代をいただきます」";
    return { ...state, log: withLog(state.log, line) };
  }
  const paid = checkout(state);
  if (paid) return { ...paid, log: withLog(paid.log, "店主「毎度あり」") };
  const line = `店主「お代は ${owed} ゴールドです。お金が足りませんよ」`;
  return { ...state, log: withLog(state.log, line) };
};

/** 払っていない物は使えない・投げられない */
export const isUnpaid = (state: GameState, id: number): boolean =>
  state.bag.inventory.some((i) => i.id === id && i.unpaid !== undefined);

/**
 * 足元に道具を置く。開いている店の風呂敷の上なら、払っていない物は売り物に戻し、
 * 自分の物は売りに出す（お金は風呂敷を出るときか店主に話しかけたときに受け取る）。風呂敷の外に置いた物は売り物にならない
 */
export const shelve = (state: GameState, dropped: Item): GameState => {
  const pos = state.hero.player.pos;
  const { unpaid, ...item } = dropped;
  const name = displayName(state.knowledge, item);
  const put = (f: FloorItem, line: string): GameState => ({
    ...state,
    floor: { ...state.floor, items: [...state.floor.items, f] },
    log: withLog(state.log, line),
  });
  if (!onOpenMat(state, pos)) return put({ pos, item }, `${name}を置いた。`);
  // 工房の装備は帰れば元に戻るので、店では買い取らない
  if (isGearKind(item.kind) && unpaid === undefined)
    return put(
      { pos, item },
      `${name}を置いた。店主は工房の品を買い取らない。`,
    );
  if (unpaid !== undefined)
    return put({ pos, item, price: unpaid }, `${name}を風呂敷に戻した。`);
  const selling = sellPriceOf(item);
  return put(
    { pos, item, selling },
    `${name}を風呂敷に置いた。風呂敷を出るときに ${selling} ゴールドで買い取られる。`,
  );
};

/** 店主が倒れたら店はなくなり、売り物も払っていない物もただになる */
const closeShop = (state: GameState): GameState => {
  const { shop: _closed, prompt: _asked, ...floor } = state.floor;
  const items = floor.items.map(({ price: _free, selling: _mine, ...f }) => f);
  return { ...state, floor: { ...floor, items }, bag: clearUnpaid(state.bag) };
};

/**
 * 手番のあと店を見張る。店主が傷つけば怒り、倒れれば店はなくなる。
 * 払っていない物を持って風呂敷の外にいれば精算する
 */
export const watchShop = (state: GameState): GameState => {
  if (!state.floor.shop) return state;
  const keeperId = state.floor.shop.keeper;
  const keeper = state.floor.enemies.find((e) => e.id === keeperId);
  if (!keeper) return closeShop(state);
  const hurt =
    keeper.hp < keeper.maxHp
      ? angerKeeper(state, "店主「よくもやったな！」")
      : state;
  return settleShop(hurt);
};
