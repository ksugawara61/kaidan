import { add, canStep, DIRS } from "../../domain/game/shared/grid/index.ts";
import { ITEM_DEFS } from "../../domain/game/shared/item/defs.ts";
import { enemyAt } from "../../domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { Dir, GameState, Item, Pos } from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { damage, hurtEnemy } from "../combat/index.ts";
import { afflictEnemy, ITEM_CONDITIONS } from "../condition/index.ts";
import { nameOf } from "../identify/index.ts";
import { placeItem, takeOne } from "../inventory/index.ts";
import { withLog } from "../shared/index.ts";

/** 投げた・撃ったものが飛ぶ最大のマス数 */
export const THROW_RANGE = 10;
/** 矢でない道具が当たったときのダメージ */
const THROWN_DAMAGE = 2;

export type Flight = {
  /** 当たった敵 */
  readonly enemy?: Enemy;
  /** 外れたときに落ちる場所（壁の手前か、飛びきった場所） */
  readonly land: Pos;
};

/** from から dir へまっすぐ飛ばす。最初に当たった敵か、止まった場所を返す */
export const flight = (state: GameState, from: Pos, dir: Dir): Flight => {
  let pos = from;
  for (let n = 0; n < THROW_RANGE; n++) {
    if (!canStep(state.floor.map, pos, DIRS[dir])) return { land: pos };
    pos = add(pos, DIRS[dir]);
    const enemy = enemyAt(state.floor.enemies, pos);
    if (enemy) return { enemy, land: pos };
  }
  return { land: pos };
};

/** 飛ばした 1 つが敵に当たったときのダメージ。矢は矢の強さ、ほかは小さな固定値 */
const impact = (rng: Rng, one: Item, enemy: Enemy): number => {
  const def = ITEM_DEFS[one.kind];
  if (def.category !== "arrow") return THROWN_DAMAGE;
  return damage(rng, { ...enemy, atk: def.power }, enemy);
};

/**
 * 持ち物の 1 つ（束なら 1 本）を向いている方向へ飛ばす。敵に当たればダメージ（状態異常の薬ならその状態異常）、
 * 外れれば落ちる。矢を撃つのも同じ。持っていなければ undefined
 */
export const throwItem = (
  state: GameState,
  rng: Rng,
  id: number,
): GameState | undefined => {
  const item = state.bag.inventory.find((i) => i.id === id);
  if (!item) return undefined;
  const { state: taken, one } = takeOne(state, item);
  const name = nameOf(state, one);
  const verb = ITEM_DEFS[one.kind].category === "arrow" ? "撃った" : "投げた";
  const thrown = { ...taken, log: withLog(taken.log, `${name}を${verb}。`) };
  const { enemy, land } = flight(
    thrown,
    state.hero.player.pos,
    state.hero.facing,
  );
  const condition = ITEM_CONDITIONS[one.kind];
  // 状態異常の薬は、当たった敵にその状態異常をかける
  if (enemy && condition) return afflictEnemy(thrown, enemy, condition);
  if (enemy) return hurtEnemy(thrown, enemy, impact(rng, one, enemy));
  const placed = placeItem(thrown, land, one);
  if (placed.at) return placed.state;
  return {
    ...placed.state,
    log: withLog(placed.state.log, `${name}は消えた。`),
  };
};
