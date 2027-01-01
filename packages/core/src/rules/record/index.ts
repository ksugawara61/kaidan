import { displayName } from "../../domain/game/sub-domains/knowledge/index.ts";
import type { Dungeon, GameState, Job } from "../../domain/game/types.ts";
import { halveMaterials } from "../../domain/shared/material/index.ts";
import type { Materials } from "../../domain/shared/material/types.ts";

/** 終わった冒険 1 回の記録。端末に保存して一覧で見る */
export type RunRecord = {
  /** 同じダンジョンにもう一度入るためのシード */
  readonly seed: number;
  /** 職業。同じダンジョンにもう一度入るときも同じ職業で入る（職業が入る前の記録にはなく、剣士として扱う） */
  readonly job?: Job;
  /** 入ったダンジョン。ダンジョンが入る前の記録にはなく、灰の深淵（地下 25 階）として扱う */
  readonly dungeon?: Dungeon;
  readonly status: "dead" | "cleared";
  /** たどり着いた階 */
  readonly depth: number;
  readonly turn: number;
  readonly level: number;
  readonly gold: number;
  /** 倒れた理由（倒した敵の名前・空腹・罠）。やり遂げたら undefined */
  readonly cause?: string;
  /** そのとき持っていた物の名前 */
  readonly items: readonly string[];
  /** 持ち帰った素材。やり遂げたら集めた分すべて、倒れたら半分（素材が入る前の記録にはない） */
  readonly materials?: Materials;
  /** 終わった時刻（ミリ秒） */
  readonly endedAt: number;
};

/** ログの「〇〇の攻撃。」から、最後に攻撃してきた相手の名前を取り出す */
const lastAttacker = (log: readonly string[]): string | undefined =>
  log
    .map((line) => /^(.+?)の攻撃。/.exec(line)?.[1])
    .filter((name) => name !== undefined)
    .at(-1);

/** 倒れた理由。攻撃されて倒れたらその相手、満腹度が 0 なら空腹、どちらでもなければ罠 */
export const causeOfDeath = (state: GameState): string =>
  lastAttacker(state.log) ?? (state.hero.fullness === 0 ? "空腹" : "罠");

/** 持ち帰る素材。やり遂げたら集めた分すべて、倒れたら素材ごとに半分（切り捨て） */
export const bringHome = (state: GameState): Materials =>
  state.status === "cleared"
    ? state.bag.materials
    : halveMaterials(state.bag.materials);

/** 終わった冒険を記録にする。まだ遊んでいる途中なら undefined */
export const recordRun = (
  state: GameState,
  endedAt: number,
): RunRecord | undefined => {
  if (state.status === "playing") return undefined;
  return {
    seed: state.seed,
    job: state.job,
    dungeon: state.dungeon,
    status: state.status,
    depth: state.depth,
    turn: state.turn,
    level: state.hero.level,
    gold: state.bag.gold,
    ...(state.status === "dead" ? { cause: causeOfDeath(state) } : {}),
    items: state.bag.inventory.map((i) => displayName(state.knowledge, i)),
    materials: bringHome(state),
    endedAt,
  };
};
