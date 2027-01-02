import {
  type Action,
  enemyCells,
  enemySize,
  type GameState,
  type Pos,
} from "@kaidan/core";
import { firstStepTo, move, occupied, walkable } from "./grid.ts";

/** ボスの大技が来る床か */
const inDanger = (state: GameState, p: Pos): boolean =>
  state.floor.boss?.telegraph?.cells.some((c) => c.x === p.x && c.y === p.y) ??
  false;

/**
 * ボスの大技が来る床にいれば、来ない床へ歩く（大技の予告を見てよける）。敵のマスは通らない
 * （殴って道をあける暇はない）。危なくなければ undefined
 */
export const dodge = (state: GameState): Action | undefined => {
  if (!inDanger(state, state.hero.player.pos)) return undefined;
  return move(
    firstStepTo(
      state,
      (p) => walkable(state, p) && !occupied(state, p) && !inDanger(state, p),
      (p) => occupied(state, p),
    ),
  );
};

/**
 * 最下階なら、ボスの隣のマスへ向かう（眠っていても起こして戦う）。大技が来る床へは踏み込まずに待つ。
 * ボスがいなければ undefined
 */
export const toBoss = (state: GameState): Action | undefined => {
  const boss = state.floor.enemies.find((e) => enemySize(e) > 1);
  if (!boss) return undefined;
  const cells = enemyCells(boss);
  const next = move(
    firstStepTo(
      state,
      (p) =>
        !inDanger(state, p) &&
        cells.some(
          (c) => Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y)) === 1,
        ),
    ),
  );
  return next ?? (state.floor.boss?.telegraph ? { type: "wait" } : undefined);
};
