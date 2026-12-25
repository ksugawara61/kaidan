import type {
  Dir,
  EnemyKind,
  FloorMap,
  GameState,
  Pos,
  Tile,
} from "@kaidan/core";
import type { PanGestureHandlerEventPayload } from "react-native-gesture-handler";

/** 画面に並べるマスの数（縦長の iPhone に合わせる） */
const VIEW = { cols: 15, rows: 21 } as const;

/** これより短いスワイプは移動にしない（指のぶれをタップ扱いにする） */
const SWIPE_THRESHOLD = 24;

const TILE_COLORS: Readonly<Record<Tile, { lit: string; remembered: string }>> =
  {
    wall: { lit: "#5b5f73", remembered: "#262833" },
    floor: { lit: "#2b2d3a", remembered: "#15161d" },
    stairs: { lit: "#e0b84f", remembered: "#6b5a2a" },
  };

const ENEMY_COLORS: Readonly<Record<EnemyKind, string>> = {
  rat: "#b08968",
  goblin: "#7cb342",
  orc: "#d84315",
};

const PLAYER_COLOR = "#4fc3f7";

/** Skia で描く盤面。座標はすべて px */
export type BoardView = {
  width: number;
  height: number;
  cells: { key: string; x: number; y: number; size: number; color: string }[];
  actors: { key: string; cx: number; cy: number; r: number; color: string }[];
};

/** スワイプの移動量を 4 方向に丸める。短すぎるときは undefined */
export const transformSwipe = (
  event: Pick<PanGestureHandlerEventPayload, "translationX" | "translationY">,
): Dir | undefined => {
  const { translationX: dx, translationY: dy } = event;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return undefined;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
};

/** プレイヤーを中央に置いた表示範囲の左上のマス。マップの端では端に寄せる */
export const transformCamera = (
  player: Pos,
  map: Pick<FloorMap, "width" | "height">,
): Pos => ({
  x: Math.max(
    0,
    Math.min(player.x - Math.floor(VIEW.cols / 2), map.width - VIEW.cols),
  ),
  y: Math.max(
    0,
    Math.min(player.y - Math.floor(VIEW.rows / 2), map.height - VIEW.rows),
  ),
});

/** 見えているマスは明るく、探索済みのマスは暗く、未探索は描かない（undefined） */
export const transformTileColor = (
  tile: Tile,
  options: { visible: boolean; explored: boolean },
): string | undefined => {
  if (options.visible) return TILE_COLORS[tile].lit;
  return options.explored ? TILE_COLORS[tile].remembered : undefined;
};

/** 状態から、表示範囲のマスと見えている敵・プレイヤーを px で並べる */
export const transformBoard = (
  game: Pick<GameState, "map" | "visible" | "explored" | "player" | "enemies">,
  options: { width: number },
): BoardView => {
  const { map, visible, explored } = game;
  const size = Math.floor(options.width / VIEW.cols);
  const origin = transformCamera(game.player.pos, map);
  const cells: BoardView["cells"] = [];
  for (let y = 0; y < Math.min(VIEW.rows, map.height); y++) {
    for (let x = 0; x < Math.min(VIEW.cols, map.width); x++) {
      const i = (origin.y + y) * map.width + origin.x + x;
      const color = transformTileColor(map.tiles[i] ?? "wall", {
        visible: visible[i] ?? false,
        explored: explored[i] ?? false,
      });
      if (color)
        cells.push({ key: String(i), x: x * size, y: y * size, size, color });
    }
  }
  const at = (p: Pos) => ({
    cx: (p.x - origin.x) * size + size / 2,
    cy: (p.y - origin.y) * size + size / 2,
  });
  const enemies = game.enemies
    .filter((e) => visible[e.pos.y * map.width + e.pos.x])
    .map((e) => ({
      key: `enemy-${e.id}`,
      ...at(e.pos),
      r: size * 0.35,
      color: ENEMY_COLORS[e.kind],
    }));
  const player = {
    key: "player",
    ...at(game.player.pos),
    r: size * 0.38,
    color: PLAYER_COLOR,
  };
  return {
    width: size * VIEW.cols,
    height: size * VIEW.rows,
    cells,
    actors: [...enemies, player],
  };
};
