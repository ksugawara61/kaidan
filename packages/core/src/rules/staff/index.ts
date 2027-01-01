import { add, canStep, DIRS } from "../../domain/game/shared/grid/index.ts";
import { ITEM_DEFS } from "../../domain/game/shared/item/defs.ts";
import { decrementItem } from "../../domain/game/sub-domains/bag/index.ts";
import { spellPower } from "../../domain/game/sub-domains/floor/sub-domains/boss/index.ts";
import {
  enemyAt,
  isBig,
  seenBy,
} from "../../domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type {
  Condition,
  Dir,
  GameState,
  Item,
  ItemKind,
} from "../../domain/game/types.ts";
import { hurtEnemy } from "../combat/index.ts";
import { afflictEnemy } from "../condition/index.ts";
import { learnKind, nameOf } from "../identify/index.ts";
import { withLog } from "../shared/index.ts";
import { flight } from "../throw/index.ts";

/** 吹き飛ばしの杖で飛ばされる最大のマス数 */
export const KNOCK_DISTANCE = 5;

/** 当たった敵に状態異常をかける杖 */
const STAFF_CONDITIONS: Readonly<Partial<Record<ItemKind, Condition>>> = {
  "staff-sleep": "sleep",
  "staff-slow": "slow",
  "staff-seal": "sealed",
};

/**
 * 敵を dir の方向へ壁かほかの敵の手前まで（最大 KNOCK_DISTANCE マス）飛ばし、ぶつけてダメージを与える。
 * ボス（2 × 2）は飛ばずに、その場でダメージだけ受ける
 */
export const knock = (
  state: GameState,
  enemy: Enemy,
  dir: Dir,
  power: number,
): GameState => {
  if (isBig(enemy))
    return hurtEnemy(state, enemy, spellPower(enemy.kind, power));
  let pos = enemy.pos;
  for (let n = 0; n < KNOCK_DISTANCE; n++) {
    const next = add(pos, DIRS[dir]);
    const blocked =
      !canStep(state.floor.map, pos, DIRS[dir]) ||
      !!enemyAt(state.floor.enemies, next);
    if (blocked) break;
    pos = next;
  }
  const moved = { ...enemy, pos };
  return hurtEnemy(
    {
      ...state,
      floor: {
        ...state.floor,
        enemies: state.floor.enemies.map((e) =>
          e.id === enemy.id ? moved : e,
        ),
      },
    },
    moved,
    power,
  );
};

/** 見えている敵すべてに power のダメージ（雷の石板・雷の呪文） */
export const blast = (state: GameState, power: number): GameState => {
  const seen = state.floor.enemies.filter((e) =>
    seenBy(state.floor.visible, state.floor.map, e),
  );
  return seen.reduce((s, enemy) => {
    const current = s.floor.enemies.find((e) => e.id === enemy.id);
    return current ? hurtEnemy(s, current, spellPower(current.kind, power)) : s;
  }, state);
};

/** 当たった敵への効き目 */
const strike = (state: GameState, item: Item, enemy: Enemy): GameState => {
  const condition = STAFF_CONDITIONS[item.kind];
  if (condition) return afflictEnemy(state, enemy, condition);
  const { power } = ITEM_DEFS[item.kind];
  if (item.kind === "staff-knock")
    return knock(state, enemy, state.hero.facing, power);
  return hurtEnemy(state, enemy, spellPower(enemy.kind, power));
};

/**
 * 杖を向いている方向へ振る。効き目はまっすぐ飛んで最初の敵に当たる。
 * 回数が 1 減り、種類が分かる。回数が残っていなければ何も起きない
 */
export const zapStaff = (state: GameState, item: Item): GameState => {
  const swung = withLog(state.log, `${nameOf(state, item)}を振った。`);
  if (item.count <= 0)
    return { ...state, log: withLog(swung, "何も起きなかった。") };
  const used = learnKind(
    { ...state, bag: decrementItem(state.bag, item.id), log: swung },
    item.kind,
  );
  const { enemy } = flight(used, state.hero.player.pos, state.hero.facing);
  if (!enemy)
    return { ...used, log: withLog(used.log, "何にも当たらなかった。") };
  return strike(used, item, enemy);
};
