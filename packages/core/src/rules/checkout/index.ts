import type { ShopAnswer } from "../../domain/game/action.ts";
import { add, canStep, DIRS } from "../../domain/game/shared/grid/index.ts";
import { enemyAt } from "../../domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import type { Dir, GameState } from "../../domain/game/types.ts";
import { withLog } from "../shared/index.ts";
import {
  checkout,
  onOpenMat,
  owedOf,
  pending,
  runOff,
  salesOf,
} from "../shop/index.ts";

/** 店主が確かめるときの言葉 */
const askLine = (state: GameState): string => {
  const owed = owedOf(state);
  const sales = salesOf(state);
  const ask =
    owed > 0 && sales > 0
      ? `お代は ${owed} ゴールド、お買い取りは ${sales} ゴールドです`
      : owed > 0
        ? `お代は ${owed} ゴールドです`
        : `${sales} ゴールドで買い取りましょう`;
  const short = state.bag.gold + sales < owed ? "。お金が足りませんよ" : "";
  return `店主「${ask}${short}」`;
};

/**
 * 風呂敷から外へ dir の方向に歩こうとしたとき、精算することがあれば店主が確かめる。
 * 確かめた状態（prompt 付き・手番は使わない）を返し、確かめることがなければ undefined
 */
export const promptLeave = (
  state: GameState,
  dir: Dir,
): GameState | undefined => {
  const from = state.hero.player.pos;
  const delta = DIRS[dir];
  const to = add(from, delta);
  const blocked =
    !canStep(state.floor.map, from, delta) ||
    !!enemyAt(state.floor.enemies, to);
  if (
    blocked ||
    !pending(state) ||
    !onOpenMat(state, from) ||
    onOpenMat(state, to)
  )
    return undefined;
  return {
    ...state,
    hero: { ...state.hero, facing: dir },
    floor: { ...state.floor, prompt: { dir } },
    log: withLog(state.log, askLine(state)),
  };
};

/** 店主の確認に答えた結果。dir があれば、その方向へ歩く（手番を使う） */
export type Answered = { readonly state: GameState; readonly dir?: Dir };

/**
 * 店主の確認に答える。払う（足りなければ払えず、確認のまま）・戻る（風呂敷に残る）・
 * 払わずに出る（払っていない物があれば店主が怒る）。確認が出ていなければ何もしない
 */
export const answerPrompt = (
  state: GameState,
  choice: ShopAnswer,
): Answered => {
  const { prompt, ...floor } = state.floor;
  if (!prompt) return { state };
  const rest = { ...state, floor };
  if (choice === "back")
    return {
      state: { ...rest, log: withLog(state.log, "店主「ごゆっくりどうぞ」") },
    };
  if (choice === "leave") return { state: runOff(rest), dir: prompt.dir };
  const paid = checkout(rest);
  if (!paid) {
    const line = "店主「お金が足りませんよ」";
    return { state: { ...state, log: withLog(state.log, line) } };
  }
  return {
    state: { ...paid, log: withLog(paid.log, "店主「毎度あり」") },
    dir: prompt.dir,
  };
};
