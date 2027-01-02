import type { MaterialDef } from "#shared/material/index.ts";
import type { MaterialKind } from "#shared/material/types.ts";
import type { EnemyKind } from "../actor/types.ts";
import type { JobSummary } from "../job/index.ts";
import type { Dungeon, DungeonTier } from "./types.ts";

export type DungeonDef = {
  readonly name: string;
  /** 級。選ぶ画面の見出し */
  readonly tier: DungeonTier;
  /** 最下階の深さ。この階は大きな部屋が 1 つだけで、ボスがいる */
  readonly depth: number;
  /** 最下階で待つボス */
  readonly boss: EnemyKind;
  /** 道中で出やすい敵（その深さに出る敵のうち、この敵が FAVORED_WEIGHT 倍出る） */
  readonly favored?: readonly EnemyKind[];
  readonly description: string;
};

/** 級の名前。選ぶ画面はこの並びで見出しを立てる */
export const DUNGEON_TIERS: Readonly<Record<DungeonTier, string>> = {
  beginner: "初級",
  intermediate: "中級",
  advanced: "上級",
};

/** ダンジョンを選ぶ画面の並び（級の易しい順に並べる） */
export const DUNGEONS: readonly Dungeon[] = [
  "shallow",
  "moss",
  "frost",
  "deep",
];

/** 道中で出やすい敵が、ほかの敵の何倍出るか */
export const FAVORED_WEIGHT = 2;

export const DUNGEON_DEFS: Readonly<Record<Dungeon, DungeonDef>> = {
  shallow: {
    name: "岩角の洞",
    tier: "beginner",
    depth: 5,
    boss: "horned-beast",
    description: "岩角の獣が眠る。突進をよければ勝てる、最初の狩り",
  },
  moss: {
    name: "水苔の岩屋",
    tier: "beginner",
    depth: 7,
    boss: "moss-toad",
    favored: ["jelly", "bat", "rat"],
    description: "苔の大蛙が眠る。跳んでくる赤い床から離れれば勝てる、次の狩り",
  },
  frost: {
    name: "霜の坑道",
    tier: "intermediate",
    depth: 13,
    boss: "frost-wolf",
    favored: ["bat", "sleeper", "wraith"],
    description: "霜の大狼が眠る。突進と氷柱。岩角の盾が役に立つ",
  },
  deep: {
    name: "灰の深淵",
    tier: "advanced",
    depth: 25,
    boss: "ash-dragon",
    description: "灰の竜が眠る。長い旅の果てに待つ大物",
  },
};

/** 道中で出やすい敵 */
export const favoredEnemies = (dungeon: Dungeon): readonly EnemyKind[] =>
  DUNGEON_DEFS[dungeon].favored ?? [];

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
  /** 級の名前（「初級」など） */
  readonly tier: string;
  readonly depth: number;
  readonly description: string;
};

/** ダンジョンを選ぶ画面に出す並び */
export const summarizeDungeons = (): DungeonSummary[] =>
  DUNGEONS.map((dungeon) => {
    const { name, tier, depth, description } = DUNGEON_DEFS[dungeon];
    return { dungeon, name, tier: DUNGEON_TIERS[tier], depth, description };
  });

/** 記録・結果の画面に名前を出すための、職業とダンジョンの並びと素材の名前 */
export type Catalog = {
  readonly jobs: readonly JobSummary[];
  readonly dungeons: readonly DungeonSummary[];
  readonly materials: Readonly<Record<MaterialKind, MaterialDef>>;
};
