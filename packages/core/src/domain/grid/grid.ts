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
  "up-left": { x: -1, y: -1 },
  "up-right": { x: 1, y: -1 },
  "down-left": { x: -1, y: 1 },
  "down-right": { x: 1, y: 1 },
};

/** 8 方向を縦横 → 斜めの順に並べたもの */
export const ALL_DIRS: readonly Dir[] = [
  "up",
  "down",
  "left",
  "right",
  "up-left",
  "up-right",
  "down-left",
  "down-right",
];

export const add = (a: Pos, b: Pos): Pos => ({ x: a.x + b.x, y: a.y + b.y });

/** 縦横斜めの 8 方向で数えた距離 */
export const chebyshev = (a: Pos, b: Pos): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** 斜めに 1 歩動くとき、縦と横の隣がどちらも壁でないか。片方でも壁なら角をまたげない */
export const cornerOpen = (map: FloorMap, from: Pos, delta: Pos): boolean =>
  delta.x === 0 ||
  delta.y === 0 ||
  (isWalkable(map, { x: from.x + delta.x, y: from.y }) &&
    isWalkable(map, { x: from.x, y: from.y + delta.y }));

/** from から delta へ 1 歩動けるか。行き先が床で、斜めなら角をまたがない */
export const canStep = (map: FloorMap, from: Pos, delta: Pos): boolean =>
  isWalkable(map, add(from, delta)) && cornerOpen(map, from, delta);

/** a と b が隣り合い（斜めを含む）、角をまたがずに攻撃が届くか */
export const reaches = (map: FloorMap, a: Pos, b: Pos): boolean =>
  chebyshev(a, b) === 1 && cornerOpen(map, a, { x: b.x - a.x, y: b.y - a.y });

/** delta の向き。縦横斜めのどれでもなければ undefined */
export const dirOf = (delta: Pos): Dir | undefined =>
  ALL_DIRS.find((d) => DIRS[d].x === delta.x && DIRS[d].y === delta.y);
