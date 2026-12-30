import type { JobSummary } from "../job/jobs.ts";
import type { Dungeon, EnemyKind } from "../state/types.ts";

export type DungeonDef = {
  readonly name: string;
  /** 最下階の深さ。この階は大きな部屋が 1 つだけで、ボスがいる */
  readonly depth: number;
  /** 最下階で待つボス */
  readonly boss: EnemyKind;
  readonly description: string;
};

/** ダンジョンを選ぶ画面の並び */
export const DUNGEONS: readonly Dungeon[] = ["shallow", "deep"];

export const DUNGEON_DEFS: Readonly<Record<Dungeon, DungeonDef>> = {
  shallow: {
    name: "岩角の洞",
    depth: 5,
    boss: "horned-beast",
    description: "地下 5 階に岩角の獣が眠る。最初の狩りに",
  },
  deep: {
    name: "灰の深淵",
    depth: 25,
    boss: "ash-dragon",
    description: "地下 25 階に灰の竜が眠る。長い旅の果ての大物",
  },
};

/** 最下階（ボスのいる大部屋）の深さ */
export const goalDepth = (dungeon: Dungeon): number =>
  DUNGEON_DEFS[dungeon].depth;

/** 最下階にいるか */
export const atLair = (state: {
  readonly dungeon: Dungeon;
  readonly depth: number;
}): boolean => state.depth >= goalDepth(state.dungeon);

/** ダンジョンを選ぶ画面の 1 行 */
export type DungeonSummary = {
  readonly dungeon: Dungeon;
  readonly name: string;
  readonly depth: number;
  readonly description: string;
};

/** ダンジョンを選ぶ画面に出す並び */
export const summarizeDungeons = (): DungeonSummary[] =>
  DUNGEONS.map((dungeon) => {
    const { name, depth, description } = DUNGEON_DEFS[dungeon];
    return { dungeon, name, depth, description };
  });

/** 記録・結果の画面に名前を出すための、職業とダンジョンの並び */
export type Catalog = {
  readonly jobs: readonly JobSummary[];
  readonly dungeons: readonly DungeonSummary[];
};
