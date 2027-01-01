import { inBounds, index } from "../../domain/game/shared/grid/index.ts";
import type { FloorMap, Pos, RoomRect } from "../../domain/game/types.ts";

/** 通路で見える範囲（マス） */
export const CORRIDOR_SIGHT = 1;

/** pos が入っている部屋 */
export const roomAt = (
  rooms: readonly RoomRect[],
  pos: Pos,
): RoomRect | undefined =>
  rooms.find(
    (r) =>
      pos.x >= r.x && pos.x < r.x + r.w && pos.y >= r.y && pos.y < r.y + r.h,
  );

/**
 * プレイヤーに見えるマス。部屋の中なら部屋全体（周りの壁と出入り口まで）、
 * 通路なら周り CORRIDOR_SIGHT マスだけ
 */
export const computeVision = (
  map: FloorMap,
  rooms: readonly RoomRect[],
  pos: Pos,
): boolean[] => {
  const visible = Array.from({ length: map.width * map.height }, () => false);
  const light = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        if (inBounds(map, { x, y })) visible[index(map, { x, y })] = true;
  };
  // 周りのマスは斜めも含めて必ず見える（角の向こうの壁も、通路を探し尽くせるように）
  const s = CORRIDOR_SIGHT;
  light(pos.x - s, pos.y - s, pos.x + s, pos.y + s);
  const room = roomAt(rooms, pos);
  if (room) light(room.x - 1, room.y - 1, room.x + room.w, room.y + room.h);
  return visible;
};
