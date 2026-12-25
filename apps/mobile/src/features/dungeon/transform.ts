import type { Dir, EnemyKind, FloorMap, Pos, Tile } from "@kaidan/core";

/** 描くマス。x・y は表示範囲の中のマスの位置 */
export type ViewCell = { key: string; x: number; y: number; color: string };

/** 画面に並べるマスの数（縦長の iPhone に合わせる） */
export const VIEW = { cols: 15, rows: 21 } as const;

/** これより短いスワイプは移動にしない（指のぶれをタップ扱いにする） */
export const SWIPE_THRESHOLD = 24;

/** スワイプの移動量を 4 方向に丸める。短すぎるときは undefined */
export const swipeToDir = (dx: number, dy: number): Dir | undefined => {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return undefined;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max));

/** プレイヤーを中央に置いた表示範囲の左上のマス。マップの端では端に寄せる */
export const cameraOrigin = (
  player: Pos,
  map: Pick<FloorMap, "width" | "height">,
): Pos => ({
  x: clamp(player.x - Math.floor(VIEW.cols / 2), 0, map.width - VIEW.cols),
  y: clamp(player.y - Math.floor(VIEW.rows / 2), 0, map.height - VIEW.rows),
});

const TILE_COLORS: Readonly<Record<Tile, { lit: string; remembered: string }>> =
  {
    wall: { lit: "#5b5f73", remembered: "#262833" },
    floor: { lit: "#2b2d3a", remembered: "#15161d" },
    stairs: { lit: "#e0b84f", remembered: "#6b5a2a" },
  };

/** 見えているマスは明るく、探索済みのマスは暗く、未探索は描かない（undefined） */
export const tileColor = (
  tile: Tile,
  visible: boolean,
  explored: boolean,
): string | undefined => {
  if (visible) return TILE_COLORS[tile].lit;
  return explored ? TILE_COLORS[tile].remembered : undefined;
};

export const ENEMY_COLORS: Readonly<Record<EnemyKind, string>> = {
  rat: "#b08968",
  goblin: "#7cb342",
  orc: "#d84315",
};

export const PLAYER_COLOR = "#4fc3f7";

/** 表示範囲のうち、描くマス（見えている、または探索済みのマス）を並べる */
export const viewCells = (
  map: FloorMap,
  visible: readonly boolean[],
  explored: readonly boolean[],
  player: Pos,
): ViewCell[] => {
  const origin = cameraOrigin(player, map);
  const cells: ViewCell[] = [];
  for (let y = 0; y < Math.min(VIEW.rows, map.height); y++) {
    for (let x = 0; x < Math.min(VIEW.cols, map.width); x++) {
      const p = { x: origin.x + x, y: origin.y + y };
      const i = p.y * map.width + p.x;
      const color = tileColor(
        map.tiles[i] ?? "wall",
        visible[i] ?? false,
        explored[i] ?? false,
      );
      if (color) cells.push({ key: `${p.x},${p.y}`, x, y, color });
    }
  }
  return cells;
};
