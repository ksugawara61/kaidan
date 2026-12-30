import { spellPower } from "../../domain/boss/bosses.ts";
import { enemyAt, isBig, seenBy } from "../../domain/enemy/footprint.ts";
import { add, canStep, DIRS } from "../../domain/grid/grid.ts";
import { ITEM_DEFS } from "../../domain/item/defs.ts";
import type {
  Condition,
  Dir,
  Enemy,
  GameState,
  Item,
  ItemKind,
} from "../../domain/state/types.ts";
import { hurtEnemy, withLog } from "../combat/combat.ts";
import { afflictEnemy } from "../condition/condition.ts";
import { learnKind, nameOf } from "../identify/identify.ts";
import { flight } from "../throw/throw.ts";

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
  if (isBig(enemy)) return hurtEnemy(state, enemy, spellPower(enemy, power));
  let pos = enemy.pos;
  for (let n = 0; n < KNOCK_DISTANCE; n++) {
    const next = add(pos, DIRS[dir]);
    const blocked =
      !canStep(state.map, pos, DIRS[dir]) || !!enemyAt(state.enemies, next);
    if (blocked) break;
    pos = next;
  }
  const moved = { ...enemy, pos };
  return hurtEnemy(
    {
      ...state,
      enemies: state.enemies.map((e) => (e.id === enemy.id ? moved : e)),
    },
    moved,
    power,
  );
};

/** 見えている敵すべてに power のダメージ（雷の石板・雷の呪文） */
export const blast = (state: GameState, power: number): GameState => {
  const seen = state.enemies.filter((e) => seenBy(state.visible, state.map, e));
  return seen.reduce((s, enemy) => {
    const current = s.enemies.find((e) => e.id === enemy.id);
    return current ? hurtEnemy(s, current, spellPower(current, power)) : s;
  }, state);
};

/** 当たった敵への効き目 */
const strike = (state: GameState, item: Item, enemy: Enemy): GameState => {
  const condition = STAFF_CONDITIONS[item.kind];
  if (condition) return afflictEnemy(state, enemy, condition);
  const { power } = ITEM_DEFS[item.kind];
  if (item.kind === "staff-knock")
    return knock(state, enemy, state.facing, power);
  return hurtEnemy(state, enemy, spellPower(enemy, power));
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
    {
      ...state,
      inventory: state.inventory.map((i) =>
        i.id === item.id ? { ...i, count: i.count - 1 } : i,
      ),
      log: swung,
    },
    item.kind,
  );
  const { enemy } = flight(used, state.player.pos, state.facing);
  if (!enemy)
    return { ...used, log: withLog(used.log, "何にも当たらなかった。") };
  return strike(used, item, enemy);
};
