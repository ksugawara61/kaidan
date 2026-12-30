import { tileAt } from "../../domain/grid/grid.ts";
import type { FloorMap, Pos, RoomRect } from "../../domain/state/types.ts";
import { roomAt } from "../../systems/fov/vision.ts";

/** 部屋の外の周り 8 マスがすべて壁か（出入り口をふさがない） */
const awayFromDoors = (map: FloorMap, rect: RoomRect, p: Pos): boolean =>
  [-1, 0, 1].every((dy) =>
    [-1, 0, 1].every((dx) => {
      const n = { x: p.x + dx, y: p.y + dy };
      return roomAt([rect], n) !== undefined || tileAt(map, n) === "wall";
    }),
  );

/**
 * 店主の立つ所。出入り口をふさがない隅を選ぶ。
 * どの隅も出入り口の隣なら、左上の隅から 1 マス内側に立つ（通路が 1 マス幅なので、隅に立つと出入り口をふさぐ）
 */
export const keeperSpot = (map: FloorMap, rect: RoomRect): Pos => {
  const right = rect.x + rect.w - 1;
  const bottom = rect.y + rect.h - 1;
  const corners = [
    { x: rect.x, y: rect.y },
    { x: right, y: rect.y },
    { x: rect.x, y: bottom },
    { x: right, y: bottom },
  ];
  return (
    corners.find((p) => awayFromDoors(map, rect, p)) ?? {
      x: rect.x + 1,
      y: rect.y + 1,
    }
  );
};
