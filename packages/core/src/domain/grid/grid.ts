import type { Dir, FloorMap, Pos, Tile } from "../state/types.ts";

export const index = (map: Pick<FloorMap, "width">, p: Pos): number =>
  p.y * map.width + p.x;

export const inBounds = (map: FloorMap, p: Pos): boolean =>
  p.x >= 0 && p.y >= 0 && p.x < map.width && p.y < map.height;

export const tileAt = (map: FloorMap, p: Pos): Tile =>
  inBounds(map, p) ? (map.tiles[index(map, p)] ?? "wall") : "wall";

export const isWalkable = (map: FloorMap, p: Pos): boolean =>
  tileAt(map, p) !== "wall";

export const samePos = (a: Pos, b: Pos): boolean => a.x === b.x && a.y === b.y;

export const DIRS: Readonly<Record<Dir, Pos>> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const add = (a: Pos, b: Pos): Pos => ({ x: a.x + b.x, y: a.y + b.y });

export const manhattan = (a: Pos, b: Pos): number =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
