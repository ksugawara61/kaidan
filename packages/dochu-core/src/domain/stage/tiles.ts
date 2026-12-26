import type { TileMap } from "../state/types.ts";

/** px の位置にあるタイルの番号。面の外は、左右と上は壁、下は穴（0）にする */
export const tileAtPoint = (map: TileMap, px: number, py: number): number => {
  const tx = Math.floor(px / map.tileSize);
  const ty = Math.floor(py / map.tileSize);
  if (ty >= map.height) return 0;
  if (tx < 0 || tx >= map.width || ty < 0) return 1;
  return map.tiles[ty * map.width + tx] ?? 0;
};

/** px の位置が足場（ぶつかるタイル）か */
export const solidAt = (map: TileMap, px: number, py: number): boolean =>
  tileAtPoint(map, px, py) !== 0;
