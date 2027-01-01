import type { MaterialDef } from "../../../shared/material/index.ts";
import type { MaterialKind } from "../../../shared/material/types.ts";
import type { EnemyKind } from "../actor/types.ts";
import type { JobSummary } from "../job/index.ts";
import type { Dungeon } from "./types.ts";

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
    description: "岩角の獣が眠る。突進をよければ勝てる、最初の狩り",
  },
  deep: {
    name: "灰の深淵",
    depth: 25,
    boss: "ash-dragon",
    description: "灰の竜が眠る。長い旅の果てに待つ大物",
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

/** 記録・結果の画面に名前を出すための、職業とダンジョンの並びと素材の名前 */
export type Catalog = {
  readonly jobs: readonly JobSummary[];
  readonly dungeons: readonly DungeonSummary[];
  readonly materials: Readonly<Record<MaterialKind, MaterialDef>>;
};
