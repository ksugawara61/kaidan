import {
  type GameState,
  type Job,
  JOBS,
  newGame,
  step,
  tileAt,
} from "@kaidan/core";
import { chooseAction } from "../bot/bot.ts";

/** 1 回の冒険の終わり方。stuck はボットが手詰まりになった（ずっと待つしかない・手の上限に達した） */
export type Outcome = "cleared" | "dead" | "stuck";

export type RunResult = {
  readonly seed: number;
  readonly outcome: Outcome;
  readonly depth: number;
  readonly level: number;
  readonly turns: number;
  /** 倒れたときに最後に攻撃してきた敵の名前 */
  readonly cause?: string;
  /** 不変条件が破れたときの説明。空なら問題なし */
  readonly violations: readonly string[];
};

/** 1 回の冒険でボットに打たせる手の上限 */
export const DEFAULT_MAX_STEPS = 20_000;
/** これだけ続けて待つしかなければ手詰まりとみなす */
const STUCK_WAITS = 200;

/** どの手のあとでも成り立つはずの決まり。破れたものを説明つきで返す */
export const checkInvariants = (state: GameState): string[] => {
  const problems: string[] = [];
  const { player, enemies, map } = state;
  if (player.hp > player.maxHp) problems.push("HP が最大を超えた");
  if (tileAt(map, player.pos) === "wall") problems.push("プレイヤーが壁の中");
  const cells = new Set([`${player.pos.x},${player.pos.y}`]);
  for (const e of enemies) {
    if (tileAt(map, e.pos) === "wall") problems.push(`敵 ${e.id} が壁の中`);
    if (e.hp <= 0) problems.push(`体力 0 の敵 ${e.id} が残っている`);
    const key = `${e.pos.x},${e.pos.y}`;
    if (cells.has(key)) problems.push(`敵 ${e.id} がほかと重なった`);
    cells.add(key);
  }
  return problems;
};

/** 最後のログから、倒れる直前に攻撃してきた敵の名前を取り出す */
const causeOf = (log: readonly string[]): string | undefined =>
  log
    .map((line) => /^(.+)の攻撃。/.exec(line)?.[1])
    .filter((name) => name !== undefined)
    .at(-1);

/** コマンドラインで渡された職業の名前。知らない名前なら投げる */
export const parseJob = (text: string): Job => {
  const job = JOBS.find((j) => j === text);
  if (!job) throw new Error(`job は ${JOBS.join("・")} のどれか`);
  return job;
};

/** seed の冒険を、job の職業でボットに最後まで遊ばせる */
export const playOnce = (
  seed: number,
  maxSteps = DEFAULT_MAX_STEPS,
  job: Job = "swordsman",
): RunResult => {
  let state = newGame(seed, job);
  const violations = new Set<string>();
  let waits = 0;
  for (let n = 0; n < maxSteps && state.status === "playing"; n++) {
    const action = chooseAction(state);
    waits = action.type === "wait" ? waits + 1 : 0;
    if (waits > STUCK_WAITS) break;
    state = step(state, action).state;
    for (const v of checkInvariants(state)) violations.add(v);
  }
  const outcome: Outcome = state.status === "playing" ? "stuck" : state.status;
  return {
    seed,
    outcome,
    depth: state.depth,
    level: state.level,
    turns: state.turn,
    ...(outcome === "dead" ? { cause: causeOf(state.log) } : {}),
    violations: [...violations],
  };
};
