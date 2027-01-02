import type { Speed, EnemyKind } from "#game/shared/actor/types.ts";
import { ENEMY_STATS } from "./stats.ts";
import type { EnemyStats } from "./types.ts";

/** 1 ターンにたまる力。ACTION_COST たまるごとに 1 回動く */
export const SPEED_POINTS: Readonly<Record<Speed, number>> = {
  slow: 1,
  normal: 2,
  fast: 4,
};
export const ACTION_COST = 2;

/**
 * 階が深くなるほどの伸び。1 階降りるごとに体力は元の 15%、経験値は 12% ずつ増え、
 * 攻撃力は 2 階ごと、防御力は 4 階ごとに 1 増える
 */
export const DEPTH_SCALING = {
  hpPercent: 15,
  xpPercent: 12,
  atkEvery: 2,
  defEvery: 4,
} as const;

/** 1 部屋に出る敵の数の上限。2 階ごとに 1 体増え、3 体で止まる */
export const MAX_ENEMIES_PER_ROOM = 3;

/**
 * 深さ depth に出る敵の並び（この中から 1 つ選ぶ）。favored の敵はそのぶん多く並べ、weight 倍出やすくする。
 * favored がなければ、並びは出る敵を 1 つずつ並べたもの（乱数の引き方はどのダンジョンでも同じ）
 */
export const enemyKindsAt = (
  depth: number,
  favored: { kinds: readonly EnemyKind[]; weight: number } = {
    kinds: [],
    weight: 1,
  },
): EnemyKind[] => {
  const kinds = (Object.keys(ENEMY_STATS) as EnemyKind[]).filter(
    (kind) =>
      ENEMY_STATS[kind].minDepth <= depth &&
      depth <= (ENEMY_STATS[kind].maxDepth ?? Number.POSITIVE_INFINITY),
  );
  const extra = kinds.filter((k) => favored.kinds.includes(k));
  return [
    ...kinds,
    ...Array.from({ length: favored.weight - 1 }, () => extra).flat(),
  ];
};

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
