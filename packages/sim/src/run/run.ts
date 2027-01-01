import {
  type Dungeon,
  DUNGEON_DEFS,
  enemyCells,
  type Floor,
  type GameState,
  GEAR_DEFS,
  type GearKind,
  type Job,
  JOBS,
  type Loadout,
  newGame,
  recordRun,
  step,
  summarizeMaterials,
  tileAt,
} from "@kaidan/core";
import { chooseAction } from "../bot/bot.ts";

const DUNGEONS = Object.keys(DUNGEON_DEFS) as Dungeon[];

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
  /** 持ち帰った素材の名前と数（やり遂げたらすべて、倒れたら半分）。手詰まりは何も持ち帰らない */
  readonly haul: Readonly<Record<string, number>>;
  /** ボスの部位（角・尾）を壊した */
  readonly broke: boolean;
  /** 不変条件が破れたときの説明。空なら問題なし */
  readonly violations: readonly string[];
};

/** 1 回の冒険でボットに打たせる手の上限 */
export const DEFAULT_MAX_STEPS = 20_000;
/** これだけ続けて待つしかなければ手詰まりとみなす */
const STUCK_WAITS = 200;

/** 敵の決まり。体力が残り、占めるマス（ボスは 2 × 2）がどれも壁でなく、taken（プレイヤーとほかの敵）と重ならない */
const enemyProblems = (
  state: GameState,
  enemy: Floor["enemies"][number],
  taken: Set<string>,
): string[] => {
  const cells = enemyCells(enemy);
  const keys = cells.map((c) => `${c.x},${c.y}`);
  const problems = [
    ...(enemy.hp <= 0 ? [`体力 0 の敵 ${enemy.id} が残っている`] : []),
    ...(cells.some((c) => tileAt(state.floor.map, c) === "wall")
      ? [`敵 ${enemy.id} が壁の中`]
      : []),
    ...(keys.some((k) => taken.has(k))
      ? [`敵 ${enemy.id} がほかと重なった`]
      : []),
  ];
  for (const k of keys) taken.add(k);
  return problems;
};

/** どの手のあとでも成り立つはずの決まり。破れたものを説明つきで返す */
export const checkInvariants = (state: GameState): string[] => {
  const { map } = state.floor;
  const { player } = state.hero;
  const problems: string[] = [];
  if (player.hp > player.maxHp) problems.push("HP が最大を超えた");
  if (tileAt(map, player.pos) === "wall") problems.push("プレイヤーが壁の中");
  const taken = new Set([`${player.pos.x},${player.pos.y}`]);
  return [
    ...problems,
    ...state.floor.enemies.flatMap((e) => enemyProblems(state, e, taken)),
  ];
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

/** コマンドラインで渡されたダンジョンの名前。知らない名前なら投げる */
export const parseDungeon = (text: string): Dungeon => {
  const dungeon = DUNGEONS.find((d) => d === text);
  if (!dungeon) throw new Error(`dungeon は ${DUNGEONS.join("・")} のどれか`);
  return dungeon;
};

/** コマンドラインで渡された工房の装備の名前（slot の枠のもの）。空なら持ち込まない。知らない名前なら投げる */
export const parseGear = (
  text: string,
  slot: "weapon" | "shield",
): GearKind | undefined => {
  if (!text) return undefined;
  const kinds = (Object.keys(GEAR_DEFS) as GearKind[]).filter(
    (k) => GEAR_DEFS[k].slot === slot,
  );
  const gear = kinds.find((k) => k === text);
  if (!gear) throw new Error(`${slot} は ${kinds.join("・")} のどれか`);
  return gear;
};

/** seed の冒険を、job の職業・dungeon のダンジョン・loadout の工房の装備でボットに最後まで遊ばせる */
export const playOnce = (
  seed: number,
  maxSteps = DEFAULT_MAX_STEPS,
  start: { job?: Job; dungeon?: Dungeon; loadout?: Loadout } = {},
): RunResult => {
  let state = newGame(seed, start.job, start.dungeon, start.loadout);
  const violations = new Set<string>();
  let waits = 0;
  for (let n = 0; n < maxSteps && state.status === "playing"; n++) {
    const action = chooseAction(state);
    waits = action.type === "wait" ? waits + 1 : 0;
    if (waits > STUCK_WAITS) break;
    state = step(state, action).state;
    for (const v of checkInvariants(state)) violations.add(v);
  }
  return resultOf(seed, state, [...violations]);
};

/** 終わった（か手を打ち切った）状態を、1 回の冒険の結果にする */
const resultOf = (
  seed: number,
  state: GameState,
  violations: readonly string[],
): RunResult => {
  const outcome: Outcome = state.status === "playing" ? "stuck" : state.status;
  const haul = summarizeMaterials(recordRun(state, 0)?.materials ?? {});
  return {
    seed,
    outcome,
    depth: state.depth,
    level: state.hero.level,
    turns: state.turn,
    ...(outcome === "dead" ? { cause: causeOf(state.log) } : {}),
    haul: Object.fromEntries(haul.map((m) => [m.name, m.count])),
    broke: state.floor.boss?.broken ?? false,
    violations,
  };
};
