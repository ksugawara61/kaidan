import type { EnemyKind } from "../state/types.ts";

export type EnemyStats = {
  readonly name: string;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  /** この深さから出る */
  readonly minDepth: number;
};

export const ENEMY_STATS: Readonly<Record<EnemyKind, EnemyStats>> = {
  rat: { name: "ネズミ", hp: 3, atk: 2, def: 0, minDepth: 1 },
  goblin: { name: "ゴブリン", hp: 6, atk: 3, def: 1, minDepth: 1 },
  orc: { name: "オーク", hp: 12, atk: 5, def: 2, minDepth: 3 },
};

export const enemyKindsAt = (depth: number): EnemyKind[] =>
  (Object.keys(ENEMY_STATS) as EnemyKind[]).filter(
    (kind) => ENEMY_STATS[kind].minDepth <= depth,
  );
