import type {
  Actor,
  Dir,
  Enemy,
  EnemyKind,
  GameState,
  Pos,
  Tile,
} from "@kaidan/core";
import {
  type SpriteUvView,
  transformSpriteUv,
  transformTint,
} from "../transform";

/** 斜め上から見下ろすカメラ。HD-2D 風に、やや浅めの角度で奥行きを見せる */
/** 床の箱の上面の高さ。キャラクター・道具はこの上に立てる */
const FLOOR_HEIGHT = 0.08;

/** マスごとの明るさのゆらぎの幅（shade は 1 ± この半分） */
const SHADE_JITTER = 0.12;

const CAMERA = { pitch: (65 * Math.PI) / 180, distance: 16 } as const;

/**
 * 向きの印を床に置く角度（ラジアン、右が 0 で反時計回り）。
 * マップの y は下が正、3D では奥（上）を向くほど角度が増える
 */
const FACING_ANGLES: Readonly<Record<Dir, number>> = {
  right: 0,
  "up-right": Math.PI / 4,
  up: Math.PI / 2,
  "up-left": (3 * Math.PI) / 4,
  left: Math.PI,
  "down-left": (-3 * Math.PI) / 4,
  down: -Math.PI / 2,
  "down-right": -Math.PI / 4,
};

/**
 * プレイヤー・敵の絵の 1 段に並ぶコマ（左から待機 2・歩き 4・攻撃 2）。
 * プレイヤーの絵（hero.png）は向きごとに段を分け、敵の絵（enemies.png）は種類ごとに段を分ける
 */
const FRAME_COLS = {
  idle: [0, 1],
  walk: [2, 3, 4, 5],
  attack: [6, 7],
} as const;

/** 絵の並んだ画像の、どの絵を貼るかを UV のずらしと倍率にする（transform.ts の transformSpriteUv） */
export type UvView = SpriteUvView;

/**
 * 動きのあるキャラクターの絵。sheet はどの画像の絵か、idle・walk・attack は待機・歩き・攻撃の各コマの UV
 */
export type FramesView = {
  sheet: UvView["sheet"];
  idle: UvView[];
  walk: UvView[];
  attack: UvView[];
};

/**
 * プレイヤー（kind が undefined）か敵の、row 段目の待機・歩き・攻撃の各コマ。
 * flip なら左右反転して貼る（右向きに描いた絵を左へ向ける）
 */
export const transformActorFrames = (
  kind: EnemyKind | undefined,
  options: { row: number; flip: boolean },
): FramesView => {
  const first = transformSpriteUv(kind);
  const uv = (col: number): UvView => ({
    ...first,
    offsetX: first.offsetX + (col + (options.flip ? 1 : 0)) * first.repeatX,
    offsetY: first.offsetY - options.row * first.repeatY,
    repeatX: options.flip ? -first.repeatX : first.repeatX,
  });
  return {
    sheet: first.sheet,
    idle: FRAME_COLS.idle.map(uv),
    walk: FRAME_COLS.walk.map(uv),
    attack: FRAME_COLS.attack.map(uv),
  };
};

/**
 * プレイヤーが向き facing を向いているときの各コマ。絵は下・上・右・左の 4 段で、
 * 斜めは左右の横向きで描く（剣を振る向きがはっきり見える。正確な向きは足元の三角で示す）
 */
export const transformHeroFrames = (facing: Dir): FramesView =>
  transformActorFrames(undefined, {
    // 斜め（up-right など）は後ろの語で左右の段になる
    row: ["down", "up", "right", "left"].findIndex((d) => facing.endsWith(d)),
    flip: false,
  });

/** 敵の各コマ。絵は右向きなので、プレイヤーが左にいれば左右反転してプレイヤーのほうを向ける */
export const transformEnemyFrames = (
  enemy: Pick<Enemy, "kind" | "pos">,
  player: Pick<Actor, "pos">,
): FramesView =>
  transformActorFrames(enemy.kind, {
    row: 0,
    flip: player.pos.x < enemy.pos.x,
  });

/** 3D に並べるマス（SceneView の tiles） */
export type TilesView = SceneView["tiles"];

/** HD-2D 風の 3D 盤面。座標はマス単位で、マップの x を 3D の x、y を 3D の z に置く */
export type SceneView = {
  /** 3D を描く領域（px） */
  width: number;
  height: number;
  /** マップのマスの数。マスの箱はこの数だけ用意して使い回す */
  capacity: number;
  /**
   * 探索済みのマス。lit は今見えているか。
   * turn（0〜3、90° 単位の向き）と shade（質感に掛ける明るさ）はマスの位置で決まり、同じ石の絵の繰り返しを目立たなくする
   */
  tiles: {
    x: number;
    y: number;
    tile: Tile;
    lit: boolean;
    turn: number;
    shade: number;
  }[];
  /** 探索済みのマスに落ちている道具 */
  items: FloorThingsView;
  /**
   * 見えている敵とプレイヤー。uv は 1 枚の絵（どの画像のどの絵か）。
   * facing はプレイヤーだけが持つ、足元に置く向きの印の角度。
   * frames があれば uv の代わりにその絵で、待機・歩き・攻撃のコマを切り替えて描く（敵はプレイヤーのほうを向く）
   */
  actors: {
    key: string;
    x: number;
    y: number;
    uv: UvView;
    tint: string;
    facing?: number;
    frames?: FramesView;
  }[];
  /** カメラが追うマス（プレイヤーの位置） */
  focus: Pos;
  /** カメラの見下ろす角度（ラジアン）と注視点からの距離（マス）。キャラクターの板もこの角度でカメラに向ける */
  camera: { pitch: number; distance: number };
  /** 床の上面の高さ */
  floor: number;
};

/** 床に置いて描く物（道具・お金・見つかった罠） */
export type FloorThingsView = {
  key: string;
  x: number;
  y: number;
  uv: UvView;
}[];

/**
 * 探索済みのマスの床の物。見つかった罠と床のお金は床の道具と同じように描く。
 * 薬・石板・杖は冒険ごとの見た目で描く
 */
export const transformFloorItems = (
  game: Pick<
    GameState,
    "map" | "explored" | "items" | "knowledge" | "traps" | "goldPiles"
  >,
): FloorThingsView => {
  const { map, explored } = game;
  return [
    ...game.traps
      .filter((t) => t.found)
      .map((t, i) => ({ key: `trap-${i}`, pos: t.pos, look: t.kind })),
    ...game.goldPiles.map((p) => ({
      key: `gold-${p.pos.x}-${p.pos.y}`,
      pos: p.pos,
      look: p,
    })),
    ...game.items.map((f) => ({
      key: `item-${f.item.id}`,
      pos: f.pos,
      look: game.knowledge.appearances[f.item.kind]?.look ?? f.item.kind,
    })),
  ]
    .filter((t) => explored[t.pos.y * map.width + t.pos.x])
    .map((t) => ({ key: t.key, ...t.pos, uv: transformSpriteUv(t.look) }));
};

/**
 * 探索済みのマスを並べる。向き（turn）と明るさ（shade）はマスの位置で決め、
 * 同じ石の絵の繰り返しを目立たなくする
 */
export const transformTiles = (
  game: Pick<GameState, "map" | "visible" | "explored">,
): TilesView => {
  const { map, visible, explored } = game;
  const tiles: SceneView["tiles"] = [];
  map.tiles.forEach((tile, i) => {
    if (!explored[i]) return;
    const x = i % map.width;
    const y = Math.floor(i / map.width);
    // 位置から決まる 0〜1 の値を 2 つ（毎回同じになる簡単なハッシュ）
    const [a, b] = [1, 2].map((salt) => {
      const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
      return n - Math.floor(n);
    });
    tiles.push({
      x,
      y,
      tile,
      lit: visible[i] ?? false,
      turn: Math.floor((a ?? 0) * 4),
      shade: 1 - SHADE_JITTER / 2 + (b ?? 0) * SHADE_JITTER,
    });
  });
  return tiles;
};

/** 状態から、探索済みのマスと見えているキャラクターを 3D に並べる形にする */
export const transformScene = (
  game: Pick<
    GameState,
    | "map"
    | "visible"
    | "explored"
    | "player"
    | "enemies"
    | "items"
    | "knowledge"
    | "traps"
    | "goldPiles"
    | "facing"
  >,
  area: { width: number; height: number },
): SceneView => {
  const { map, visible } = game;
  const enemies = game.enemies
    .filter((e) => visible[e.pos.y * map.width + e.pos.x])
    .map((e) => ({
      key: `enemy-${e.id}`,
      ...e.pos,
      uv: transformSpriteUv(e.kind),
      tint: transformTint(e),
      frames: transformEnemyFrames(e, game.player),
    }));
  const player = {
    key: "player",
    ...game.player.pos,
    uv: transformSpriteUv(undefined),
    tint: transformTint(game.player),
    facing: FACING_ANGLES[game.facing],
    frames: transformHeroFrames(game.facing),
  };
  return {
    ...area,
    capacity: map.width * map.height,
    tiles: transformTiles(game),
    items: transformFloorItems(game),
    actors: [...enemies, player],
    focus: game.player.pos,
    camera: CAMERA,
    floor: FLOOR_HEIGHT,
  };
};
