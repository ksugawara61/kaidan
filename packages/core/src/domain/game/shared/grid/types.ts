export type Pos = { readonly x: number; readonly y: number };

export type Tile = "wall" | "floor" | "stairs";

/** 8 方向。斜めは縦と横をつないで書く */
/** 8 方向。斜めは縦と横をつないで書く */
export type Dir =
  | "up"
  | "down"
  | "left"
  | "right"
  | "up-left"
  | "up-right"
  | "down-left"
  | "down-right";

/** 部屋の範囲（壁を含まない床の矩形） */
/** 部屋の範囲（壁を含まない床の矩形） */
export type RoomRect = Pos & { readonly w: number; readonly h: number };

export type FloorMap = {
  readonly width: number;
  readonly height: number;
  /** y * width + x の 1 次元配列 */
  /** y * width + x の 1 次元配列 */
  readonly tiles: readonly Tile[];
};
