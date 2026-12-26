import type { Enemy, TileMap } from "../../domain/state/types.ts";
import { TUNING } from "../../domain/tuning/tuning.ts";
import { groundAhead, moveBody } from "../../systems/collide/collide.ts";

/**
 * 化け狸の 1 フレーム。足場の上を行き来し、壁か崖の手前で引き返す。
 * のけぞっている間は歩かず、倒れたら消えるまで数えるだけ
 */
export const stepEnemy = (map: TileMap, enemy: Enemy): Enemy => {
  if (enemy.defeated > 0) return { ...enemy, defeated: enemy.defeated - 1 };
  const hurt = Math.max(0, enemy.hurt - 1);
  const walking = hurt === 0;
  const vx = walking ? enemy.facing * TUNING.enemySpeed : enemy.vx * 0.85;
  const vy = Math.min(enemy.vy + TUNING.gravity, TUNING.maxFall);
  const moved = moveBody(map, { ...enemy, hurt, vx, vy });
  const turn =
    walking &&
    moved.onGround &&
    (moved.hitWall || !groundAhead(map, moved, enemy.facing));
  const { hitWall: _, ...rest } = moved;
  return {
    ...rest,
    facing: turn ? (enemy.facing === 1 ? -1 : 1) : enemy.facing,
  };
};
