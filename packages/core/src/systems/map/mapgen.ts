import { index } from "../../domain/grid/grid.ts";
import type { Rng } from "../../domain/rng/rng.ts";
import type { FloorMap, Pos, Tile } from "../../domain/state/types.ts";

export type Room = {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
};

export type GeneratedFloor = {
  readonly map: FloorMap;
  readonly rooms: readonly Room[];
  readonly start: Pos;
  readonly stairs: Pos;
};

export type MapGenOptions = {
  readonly width: number;
  readonly height: number;
  readonly maxRooms: number;
  readonly minRoomSize: number;
  readonly maxRoomSize: number;
};

export const DEFAULT_MAPGEN: MapGenOptions = {
  width: 40,
  height: 28,
  maxRooms: 12,
  minRoomSize: 4,
  maxRoomSize: 9,
};

export const roomCenter = (r: Room): Pos => ({
  x: r.x + Math.floor(r.w / 2),
  y: r.y + Math.floor(r.h / 2),
});

/** 1 マスの壁をあけて重なるか */
const overlaps = (a: Room, b: Room): boolean =>
  a.x - 1 < b.x + b.w &&
  a.x + a.w + 1 > b.x &&
  a.y - 1 < b.y + b.h &&
  a.y + a.h + 1 > b.y;

/** 重ならない部屋を置けるだけ置く。試行回数を固定して、乱数の消費量をシードだけで決める */
const placeRooms = (rng: Rng, options: MapGenOptions): Room[] => {
  const rooms: Room[] = [];
  for (let attempt = 0; attempt < options.maxRooms * 5; attempt++) {
    if (rooms.length >= options.maxRooms) break;
    const w = rng.int(options.minRoomSize, options.maxRoomSize);
    const h = rng.int(options.minRoomSize, options.maxRoomSize);
    const room: Room = {
      x: rng.int(1, options.width - w - 2),
      y: rng.int(1, options.height - h - 2),
      w,
      h,
    };
    if (!rooms.some((r) => overlaps(r, room))) rooms.push(room);
  }
  return rooms;
};

const carveRect = (tiles: Tile[], width: number, from: Pos, to: Pos): void => {
  for (let y = Math.min(from.y, to.y); y <= Math.max(from.y, to.y); y++) {
    for (let x = Math.min(from.x, to.x); x <= Math.max(from.x, to.x); x++) {
      tiles[index({ width }, { x, y })] = "floor";
    }
  }
};

/** 2 点を L 字の通路でつなぐ。どちらに先に曲がるかは乱数で決める */
const carveCorridor = (
  rng: Rng,
  tiles: Tile[],
  width: number,
  a: Pos,
  b: Pos,
): void => {
  const corner = rng.next() < 0.5 ? { x: b.x, y: a.y } : { x: a.x, y: b.y };
  carveRect(tiles, width, a, corner);
  carveRect(tiles, width, corner, b);
};

/**
 * 部屋と通路のマップを作る。部屋を順に置き、直前の部屋の中心と
 * L 字の通路でつなぐので、全部屋が連結になる。
 * 最初の部屋が開始地点、最後の部屋に階段を置く。
 */
export const generateFloor = (
  rng: Rng,
  options: MapGenOptions = DEFAULT_MAPGEN,
): GeneratedFloor => {
  const { width, height } = options;
  const tiles: Tile[] = Array.from({ length: width * height }, () => "wall");
  const rooms = placeRooms(rng, options);
  const first = rooms[0];
  const last = rooms[rooms.length - 1];
  if (!first || !last || rooms.length < 2) {
    throw new Error("map generation produced fewer than 2 rooms");
  }
  rooms.forEach((room, i) => {
    carveRect(tiles, width, room, {
      x: room.x + room.w - 1,
      y: room.y + room.h - 1,
    });
    const prev = rooms[i - 1];
    if (prev)
      carveCorridor(rng, tiles, width, roomCenter(prev), roomCenter(room));
  });
  const stairs = roomCenter(last);
  tiles[index({ width }, stairs)] = "stairs";
  return {
    map: { width, height, tiles },
    rooms,
    start: roomCenter(first),
    stairs,
  };
};
