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

/**
 * キャラクターの絵。Kenney「Tiny Dungeon」（CC0）の tilemap_packed.png（16px のマスが 12 列×11 行）の
 * 何番目のマスかを、左上から右へ数えた番号で書く
 */
const SPRITE_SHEET = { tile: 16, cols: 12, rows: 11 } as const;
const ENEMY_SPRITES: Readonly<Record<EnemyKind, number>> = {
  rat: 123,
  goblin: 110,
  orc: 109,
};
const PLAYER_SPRITE = 96;

type Rect = { x: number; y: number; width: number; height: number };

/** Skia で描く盤面。座標はすべて px */
export type BoardView = {
  width: number;
  height: number;
  cells: { key: string; x: number; y: number; size: number; color: string }[];
  actors: ({ key: string } & SpriteView)[];
};

/** clip のマスに、絵の並んだ画像全体を image の位置と大きさで描くと、1 体分だけが見える */
export type SpriteView = { clip: Rect; image: Rect };

/** HUD に出す数値とログ */
export type HudView = {
  depth: number;
  turn: number;
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  nextXp: number;
  atk: number;
  def: number;
  log: readonly string[];
};

/** 状態から HUD の数値を取り出す。次のレベルに要る経験値（nextXp）は core の xpToNext で求めて渡す */
export const transformHud = (
  game: Pick<GameState, "depth" | "turn" | "player" | "level" | "xp" | "log">,
  options: { nextXp: number },
): HudView => ({
  depth: game.depth,
  turn: game.turn,
  hp: game.player.hp,
  maxHp: game.player.maxHp,
  level: game.level,
  xp: game.xp,
  nextXp: options.nextXp,
  atk: game.player.atk,
  def: game.player.def,
  log: game.log,
});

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

/** 表示範囲の cell のマス（一辺 size px）に、画像の sprite 番目の絵がちょうど重なるように画像全体を置く */
export const transformSprite = (
  cell: Pos,
  options: { sprite: number; size: number },
): SpriteView => {
  const { sprite, size } = options;
  const scale = size / SPRITE_SHEET.tile;
  const col = sprite % SPRITE_SHEET.cols;
  const row = Math.floor(sprite / SPRITE_SHEET.cols);
  const x = cell.x * size;
  const y = cell.y * size;
  return {
    clip: { x, y, width: size, height: size },
    image: {
      x: x - col * size,
      y: y - row * size,
      width: SPRITE_SHEET.cols * SPRITE_SHEET.tile * scale,
      height: SPRITE_SHEET.rows * SPRITE_SHEET.tile * scale,
    },
  };
};

/** 状態から、表示範囲のマスと見えている敵・プレイヤーを px で並べる。盤面は領域（px）の縦横どちらにも収める */
export const transformBoard = (
  game: Pick<GameState, "map" | "visible" | "explored" | "player" | "enemies">,
  area: { width: number; height: number },
): BoardView => {
  const { map, visible, explored } = game;
  const size = Math.floor(
    Math.min(area.width / VIEW.cols, area.height / VIEW.rows),
  );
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
  const cell = (p: Pos): Pos => ({ x: p.x - origin.x, y: p.y - origin.y });
  const enemies = game.enemies
    .filter((e) => visible[e.pos.y * map.width + e.pos.x])
    .map((e) => ({
      key: `enemy-${e.id}`,
      ...transformSprite(cell(e.pos), { sprite: ENEMY_SPRITES[e.kind], size }),
    }));
  const player = {
    key: "player",
    ...transformSprite(cell(game.player.pos), { sprite: PLAYER_SPRITE, size }),
  };
  return {
    width: size * VIEW.cols,
    height: size * VIEW.rows,
    cells,
    actors: [...enemies, player],
  };
};

/** キャラクターの絵が Tiny Dungeon の何番目のマスか。敵の種類で引き、undefined ならプレイヤー */
export const transformActorSprite = (kind: EnemyKind | undefined): number =>
  kind ? ENEMY_SPRITES[kind] : PLAYER_SPRITE;
