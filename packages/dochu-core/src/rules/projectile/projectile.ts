import { solidAt } from "../../domain/stage/tiles.ts";
import type { Projectile, TileMap } from "../../domain/state/types.ts";

/** 手裏剣を進める。壁に刺さるか、飛べる長さを過ぎたら消える */
export const stepProjectiles = (
  map: TileMap,
  projectiles: readonly Projectile[],
): Projectile[] =>
  projectiles
    .map((p) => ({ ...p, x: p.x + p.vx, life: p.life - 1 }))
    .filter((p) => p.life > 0 && !solidAt(map, p.x + p.w / 2, p.y + p.h / 2));
