import { chebyshev, samePos } from "../../../../shared/grid/index.ts";
import type { Pos } from "../../../../shared/grid/types.ts";
import { ENEMY_STATS } from "./stats.ts";
import type { Enemy } from "./types.ts";

type Placed = Pick<Enemy, "kind" | "pos">;

/** 占めるマスの一辺。ボスは 2、ほかは 1 */
export const enemySize = (enemy: Pick<Enemy, "kind">): number =>
  ENEMY_STATS[enemy.kind].size ?? 1;

/** 1 マスより大きい（ボス） */
export const isBig = (enemy: Pick<Enemy, "kind">): boolean =>
  enemySize(enemy) > 1;

/** pos を左上にしたとき、その敵が占めるマス（左上から横へ、上の段から） */
export const cellsAt = (enemy: Pick<Enemy, "kind">, pos: Pos): Pos[] => {
  const size = enemySize(enemy);
  return Array.from({ length: size * size }, (_, i) => ({
    x: pos.x + (i % size),
    y: pos.y + Math.floor(i / size),
  }));
};

/** 敵が占めるマス。ふつうの敵は pos の 1 マス、ボスは pos を左上にした 2 × 2 */
export const enemyCells = (enemy: Placed): Pos[] => cellsAt(enemy, enemy.pos);

/** 敵が p のマスを占めているか */
export const occupies = (enemy: Placed, p: Pos): boolean =>
  enemyCells(enemy).some((c) => samePos(c, p));

/** p のマスを占めている敵 */
export const enemyAt = <E extends Placed>(
  enemies: readonly E[],
  p: Pos,
): E | undefined => enemies.find((e) => occupies(e, p));

/** 敵が占めるマスのうち、p にいちばん近いマス（同じ近さなら左上から数えて先のマス） */
export const nearestCell = (enemy: Placed, p: Pos): Pos =>
  enemyCells(enemy).reduce((best, c) =>
    chebyshev(c, p) < chebyshev(best, p) ? c : best,
  );

/** p から敵までの距離（縦横斜めの 8 方向で、いちばん近いマスまで） */
export const distanceTo = (enemy: Placed, p: Pos): number =>
  chebyshev(nearestCell(enemy, p), p);

/** 敵の真ん中（ふつうの敵はそのマス、ボスは 2 × 2 の中心で、0.5 刻み） */
export const enemyCenter = (enemy: Placed): Pos => {
  const half = (enemySize(enemy) - 1) / 2;
  return { x: enemy.pos.x + half, y: enemy.pos.y + half };
};

/** 敵が見えているか。占めるマスのどれかが visible（map.tiles と同じ並び）で見えていれば見える */
export const seenBy = (
  visible: readonly boolean[],
  map: { readonly width: number },
  enemy: Placed,
): boolean =>
  enemyCells(enemy).some((c) => visible[c.y * map.width + c.x] === true);
