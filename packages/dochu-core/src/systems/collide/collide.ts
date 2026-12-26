import { solidAt } from "../../domain/stage/tiles.ts";
import type { Body, TileMap } from "../../domain/state/types.ts";

/** 箱の辺を少し内側に寄せて、隣のタイルに触れているだけで当たりにしない */
const EPSILON = 0.01;

/** 箱の上下の辺に沿って、タイルの大きさ以下の間隔で点を取る */
const samples = (from: number, size: number, step: number): number[] => {
  const count = Math.ceil(size / step) + 1;
  return Array.from({ length: count }, (_, i) =>
    Math.min(from + i * step, from + size - EPSILON),
  ).map((v, i) => (i === 0 ? v + EPSILON : v));
};

/** 横に動かす。壁に当たったら壁の手前で止める */
const moveX = (map: TileMap, body: Body, dx: number) => {
  const x = body.x + dx;
  const edge = dx > 0 ? x + body.w - EPSILON : x + EPSILON;
  const hit =
    dx !== 0 &&
    samples(body.y, body.h, map.tileSize).some((y) => solidAt(map, edge, y));
  if (!hit) return { x, hitWall: false };
  const tile = Math.floor(edge / map.tileSize) * map.tileSize;
  return { x: dx > 0 ? tile - body.w : tile + map.tileSize, hitWall: true };
};

/** 縦に動かす。床に当たったら着地、天井に当たったら頭を打って止める */
const moveY = (map: TileMap, body: Body, dy: number) => {
  const y = body.y + dy;
  const edge = dy >= 0 ? y + body.h : y;
  const hit = samples(body.x, body.w, map.tileSize).some((x) =>
    solidAt(map, x, edge - (dy >= 0 ? EPSILON : -EPSILON)),
  );
  if (!hit) return { y, hit: false };
  const tile = Math.floor(edge / map.tileSize) * map.tileSize;
  return { y: dy >= 0 ? tile - body.h : tile + map.tileSize, hit: true };
};

/**
 * 速さのぶんだけ動かし、地形にぶつかったところで止める。横、縦の順に 1 軸ずつ動かす。
 * 1 フレームに動くのはタイル 1 枚より短い前提（速さの上限は TUNING で抑えている）
 */
export const moveBody = <T extends Body>(
  map: TileMap,
  body: T,
): T & { hitWall: boolean } => {
  const { x, hitWall } = moveX(map, body, body.vx);
  const moved = { ...body, x };
  const { y, hit } = moveY(map, moved, body.vy);
  const landed = hit && body.vy >= 0;
  return {
    ...moved,
    y,
    vx: hitWall ? 0 : body.vx,
    vy: hit ? 0 : body.vy,
    onGround: landed,
    hitWall,
  };
};

/** 箱の向いている側の足元の先に足場があるか（敵が崖で引き返すのに使う） */
export const groundAhead = (
  map: TileMap,
  body: Body,
  facing: 1 | -1,
): boolean => {
  const x = facing > 0 ? body.x + body.w + 1 : body.x - 1;
  return solidAt(map, x, body.y + body.h + 1);
};
