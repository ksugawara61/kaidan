import type { Action } from "../../domain/game/action.ts";
import {
  addCondition,
  CONDITIONS,
  hasCondition,
  tickConditions,
} from "../../domain/game/shared/condition/index.ts";
import { ALL_DIRS } from "../../domain/game/shared/grid/index.ts";
import {
  isBig,
  seenBy,
} from "../../domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import { ENEMY_STATS } from "../../domain/game/sub-domains/floor/sub-domains/enemy/stats.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type {
  Condition,
  GameState,
  ItemKind,
} from "../../domain/game/types.ts";
import type { Rng } from "../../domain/shared/rng/index.ts";
import { afflictBoss } from "../resist/index.ts";
import { withLog } from "../shared/index.ts";

/** 飲むと自分に、投げて当てると敵にかかる状態異常 */
export const ITEM_CONDITIONS: Readonly<Partial<Record<ItemKind, Condition>>> = {
  "potion-sleep": "sleep",
  "potion-confuse": "confused",
  "potion-haste": "fast",
};

/** プレイヤーに状態異常をかけ、記録に出す */
export const afflictPlayer = (
  state: GameState,
  condition: Condition,
): GameState => ({
  ...state,
  hero: { ...state.hero, player: addCondition(state.hero.player, condition) },
  log: withLog(state.log, `${CONDITIONS[condition].start}。`),
});

/** 敵に状態異常をかけ、記録に出す */
export const afflictEnemy = (
  state: GameState,
  enemy: Enemy,
  condition: Condition,
): GameState =>
  isBig(enemy)
    ? afflictBoss(state, enemy, condition)
    : afflictSmall(state, enemy, condition);

/** ふつうの敵に状態異常をかける */
const afflictSmall = (
  state: GameState,
  enemy: Enemy,
  condition: Condition,
): GameState => ({
  ...state,
  floor: {
    ...state.floor,
    enemies: state.floor.enemies.map((e) =>
      e.id === enemy.id ? addCondition(e, condition) : e,
    ),
  },
  log: withLog(
    state.log,
    `${ENEMY_STATS[enemy.kind].name}は${CONDITIONS[condition].start}。`,
  ),
});

/** 手番を使う行動（向きを変える・名前を付ける以外） */
export type TurnAction = Exclude<Action, { type: "face" | "label" | "answer" }>;

/**
 * 状態異常で行動が変わる。眠っていれば何をしても待つだけ、
 * 混乱していれば歩く向き・攻撃する向きがでたらめになる
 */
export const disturbAction = (
  state: GameState,
  rng: Rng,
  action: TurnAction,
): TurnAction => {
  if (hasCondition(state.hero.player, "sleep")) return { type: "wait" };
  const swings = action.type === "move" || action.type === "attack";
  if (swings && hasCondition(state.hero.player, "confused"))
    return {
      type: action.type,
      dir: ALL_DIRS[rng.int(0, ALL_DIRS.length - 1)] ?? state.hero.facing,
    };
  return action;
};

/**
 * このターンに敵が動く回数。プレイヤーが倍速なら 2 ターンに 1 回、
 * 鈍足なら 1 ターンに 2 回
 */
export const enemyRounds = (state: GameState): number => {
  if (hasCondition(state.hero.player, "slow")) return 2;
  if (hasCondition(state.hero.player, "fast"))
    return state.turn % 2 === 0 ? 1 : 0;
  return 1;
};

/** プレイヤーの状態異常を 1 ターン進め、切れたものを記録に出す */
export const tickPlayer = (state: GameState): GameState => {
  const { actor, ended } = tickConditions(state.hero.player);
  if (ended.length === 0 && actor === state.hero.player) return state;
  const lines = ended.map((c) => `${CONDITIONS[c].end}。`);
  return {
    ...state,
    hero: { ...state.hero, player: actor },
    log: withLog(state.log, ...lines),
  };
};

/** 見えている敵すべてに状態異常をかける */
export const afflictVisible = (
  state: GameState,
  condition: Condition,
): GameState =>
  state.floor.enemies
    .filter((e) => seenBy(state.floor.visible, state.floor.map, e))
    .reduce((s, enemy) => afflictEnemy(s, enemy, condition), state);
