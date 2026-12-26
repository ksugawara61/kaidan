import type { EnemyKind } from "../state/types.ts";

/** 速さ。ふつうは 1 ターンに 1 回、速いと 2 回、遅いと 2 ターンに 1 回動く */
export type Speed = "slow" | "normal" | "fast";

/** 1 ターンにたまる力。ACTION_COST たまるごとに 1 回動く */
export const SPEED_POINTS: Readonly<Record<Speed, number>> = {
  slow: 1,
  normal: 2,
  fast: 4,
};
export const ACTION_COST = 2;

export type EnemyStats = {
  readonly name: string;
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  /** 地下 1 階で倒したときの経験値 */
  readonly xp: number;
  /** この深さから出る */
  readonly minDepth: number;
  readonly speed: Speed;
};

export const ENEMY_STATS: Readonly<Record<EnemyKind, EnemyStats>> = {
  rat: {
    name: "ネズミ",
    hp: 3,
    atk: 2,
    def: 0,
    xp: 2,
    minDepth: 1,
    speed: "normal",
  },
  goblin: {
    name: "ゴブリン",
    hp: 6,
    atk: 3,
    def: 1,
    xp: 4,
    minDepth: 1,
    speed: "normal",
  },
  /** 弱いが 1 ターンに 2 回動く。逃げても追いつかれる */
  bat: {
    name: "コウモリ",
    hp: 4,
    atk: 2,
    def: 0,
    xp: 5,
    minDepth: 2,
    speed: "fast",
  },
  orc: {
    name: "オーク",
    hp: 12,
    atk: 5,
    def: 2,
    xp: 9,
    minDepth: 3,
    speed: "normal",
  },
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

/** このターンに動ける回数と、余った力。力は次のターンに持ち越す */
export const actionsThisTurn = (
  energy: number,
  speed: Speed,
): { actions: number; energy: number } => {
  const total = energy + SPEED_POINTS[speed];
  return {
    actions: Math.floor(total / ACTION_COST),
    energy: total % ACTION_COST,
  };
};
