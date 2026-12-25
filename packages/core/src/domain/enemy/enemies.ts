import type { EnemyKind } from "../state/types.ts";

export type EnemyStats = {
  readonly name: string;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  /** 地下 1 階で倒したときの経験値 */
  readonly xp: number;
  /** この深さから出る */
  readonly minDepth: number;
};

export const ENEMY_STATS: Readonly<Record<EnemyKind, EnemyStats>> = {
  rat: { name: "ネズミ", hp: 3, atk: 2, def: 0, xp: 2, minDepth: 1 },
  goblin: { name: "ゴブリン", hp: 6, atk: 3, def: 1, xp: 4, minDepth: 1 },
  orc: { name: "オーク", hp: 12, atk: 5, def: 2, xp: 9, minDepth: 3 },
};

/**
 * 階が深くなるほどの伸び。1 階降りるごとに体力と経験値は元の 25% ずつ増え、
 * 攻撃力は 2 階ごと、防御力は 4 階ごとに 1 増える
 */
export const DEPTH_SCALING = {
  hpPercent: 25,
  xpPercent: 25,
  atkEvery: 2,
  defEvery: 4,
} as const;

/** 1 部屋に出る敵の数の上限。2 階ごとに 1 体増え、3 体で止まる */
export const MAX_ENEMIES_PER_ROOM = 3;

export const enemyKindsAt = (depth: number): EnemyKind[] =>
  (Object.keys(ENEMY_STATS) as EnemyKind[]).filter(
    (kind) => ENEMY_STATS[kind].minDepth <= depth,
  );

/** 深さ depth に出る kind の能力と、倒したときの経験値 */
export const enemyStatsAt = (kind: EnemyKind, depth: number): EnemyStats => {
  const base = ENEMY_STATS[kind];
  const below = Math.max(0, depth - 1);
  const grow = (value: number, percent: number) =>
    value + Math.floor((value * percent * below) / 100);
  return {
    ...base,
    hp: grow(base.hp, DEPTH_SCALING.hpPercent),
    atk: base.atk + Math.floor(below / DEPTH_SCALING.atkEvery),
    def: base.def + Math.floor(below / DEPTH_SCALING.defEvery),
    xp: grow(base.xp, DEPTH_SCALING.xpPercent),
  };
};

/** 深さ depth の 1 部屋に出る敵の数の上限（0 体からこの数までのどれか） */
export const enemiesPerRoomAt = (depth: number): number =>
  Math.min(MAX_ENEMIES_PER_ROOM, 1 + Math.floor(Math.max(0, depth - 1) / 2));
