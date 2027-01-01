import {
  inBounds,
  index,
  tileAt,
} from "../../domain/game/shared/grid/index.ts";
import type { FloorMap, Pos } from "../../domain/game/types.ts";

/** 八分円の座標変換 [xx, xy, yx, yy] */
type Octant = readonly [number, number, number, number];

const OCTANTS: readonly Octant[] = [
  [1, 0, 0, 1],
  [0, 1, 1, 0],
  [0, -1, 1, 0],
  [-1, 0, 0, 1],
  [-1, 0, 0, -1],
  [0, -1, -1, 0],
  [0, 1, -1, 0],
  [1, 0, 0, -1],
];

type Context = {
  readonly map: FloorMap;
  readonly origin: Pos;
  readonly radius: number;
  readonly octant: Octant;
  readonly visible: boolean[];
};

/** 1 行を走査する間の状態。壁の切れ目で影の開始の傾きを更新する */
type Scan = { blocked: boolean; start: number; nextStart: number };

const toMap = (
  { origin, octant: [xx, xy, yx, yy] }: Context,
  dx: number,
  dy: number,
): Pos => ({
  x: origin.x + dx * xx + dy * xy,
  y: origin.y + dx * yx + dy * yy,
});

const mark = (ctx: Context, p: Pos): void => {
  if (inBounds(ctx.map, p)) ctx.visible[index(ctx.map, p)] = true;
};

/** 1 マスを見えるようにし、壁なら影を作って次の行から先を再帰で照らす */
const visitCell = (
  ctx: Context,
  scan: Scan,
  cell: { distance: number; dx: number; leftSlope: number; rightSlope: number },
): void => {
  const dy = -cell.distance;
  const p = toMap(ctx, cell.dx, dy);
  if (cell.dx * cell.dx + dy * dy <= ctx.radius * ctx.radius) mark(ctx, p);
  const wall = tileAt(ctx.map, p) === "wall";
  if (scan.blocked) {
    if (wall) {
      scan.nextStart = cell.rightSlope;
      return;
    }
    scan.blocked = false;
    scan.start = scan.nextStart;
    return;
  }
  if (wall && cell.distance < ctx.radius) {
    scan.blocked = true;
    castLight(ctx, cell.distance + 1, scan.start, cell.leftSlope);
    scan.nextStart = cell.rightSlope;
  }
};

/** 原点から distance 離れた 1 行を、傾き start から endSlope の範囲だけ走査する */
const scanRow = (
  ctx: Context,
  distance: number,
  start: number,
  endSlope: number,
): Scan => {
  const scan: Scan = { blocked: false, start, nextStart: start };
  const dy = -distance;
  for (let dx = -distance; dx <= 0; dx++) {
    const leftSlope = (dx - 0.5) / (dy + 0.5);
    const rightSlope = (dx + 0.5) / (dy - 0.5);
    if (scan.start < rightSlope) continue;
    if (endSlope > leftSlope) break;
    visitCell(ctx, scan, { distance, dx, leftSlope, rightSlope });
  }
  return scan;
};

const castLight = (
  ctx: Context,
  row: number,
  startSlope: number,
  endSlope: number,
): void => {
  let start = startSlope;
  for (
    let distance = row;
    distance <= ctx.radius && start >= endSlope;
    distance++
  ) {
    const scan = scanRow(ctx, distance, start, endSlope);
    if (scan.blocked) return;
    start = scan.start;
  }
};

/**
 * 再帰シャドウキャスティングで origin から見えるマスを返す。
 * 壁そのものは見える（光をさえぎるが、表面は見える）。
 */
export const computeFov = (
  map: FloorMap,
  origin: Pos,
  radius: number,
): boolean[] => {
  const visible = Array.from({ length: map.width * map.height }, () => false);
  if (inBounds(map, origin)) visible[index(map, origin)] = true;
  for (const octant of OCTANTS) {
    castLight({ map, origin, radius, octant, visible }, 1, 1, 0);
  }
  return visible;
};
