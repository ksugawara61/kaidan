import { index } from "../../domain/game/shared/grid/index.ts";
import type { FloorMap, Pos, RoomRect, Tile } from "../../domain/game/types.ts";

/** 最下階の大部屋。lair はボス（2 × 2）の左上のマス、start はプレイヤーが降り立つマス */
export type Arena = {
  readonly map: FloorMap;
  readonly room: RoomRect;
  readonly start: Pos;
  readonly lair: Pos;
};

/** 大部屋の広さ。マップの広さはふつうの階と同じにして、真ん中に置く */
export const ARENA = {
  width: 40,
  height: 28,
  roomWidth: 16,
  roomHeight: 10,
} as const;

/**
 * 最下階のマップを作る。真ん中に壁のない大きな部屋が 1 つだけあり、階段も通路もない。
 * プレイヤーは左の端の真ん中、ボスは右の奥（壁から 1 マスあけた所）にいる。乱数は使わない
 */
export const generateArena = (): Arena => {
  const { width, height, roomWidth: w, roomHeight: h } = ARENA;
  const room = {
    x: Math.floor((width - w) / 2),
    y: Math.floor((height - h) / 2),
    w,
    h,
  };
  const tiles: Tile[] = Array.from({ length: width * height }, () => "wall");
  for (let y = room.y; y < room.y + h; y++)
    for (let x = room.x; x < room.x + w; x++)
      tiles[index({ width }, { x, y })] = "floor";
  const middle = room.y + Math.floor(h / 2);
  return {
    map: { width, height, tiles },
    room,
    start: { x: room.x + 1, y: middle },
    lair: { x: room.x + w - 3, y: middle - 1 },
  };
};
