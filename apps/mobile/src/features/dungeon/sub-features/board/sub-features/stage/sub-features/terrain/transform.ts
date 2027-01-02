import type { Dungeon, Floor, Tile } from "@kaidan/core";

/** マスごとの明るさのゆらぎの幅（shade は 1 ± この半分） */
const SHADE_JITTER = 0.12;

/**
 * 探索済みのマス。lit は今見えているか。
 * turn（0〜3、90° 単位の向き）と shade（質感に掛ける明るさ）はマスの位置で決まり、同じ石の絵の繰り返しを目立たなくする
 */
export type TilesView = {
  x: number;
  y: number;
  tile: Tile;
  lit: boolean;
  turn: number;
  shade: number;
}[];

/**
 * 探索済みのマスを並べる。向き（turn）と明るさ（shade）はマスの位置で決め、
 * 同じ石の絵の繰り返しを目立たなくする
 */
export const transformTiles = (
  game: Pick<Floor, "map" | "visible" | "explored">,
): TilesView => {
  const { map, visible, explored } = game;
  const tiles: TilesView = [];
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

/**
 * 床・壁の質感の画像に掛け合わせる色。color は見えているマス、remembered は探索済みで今は見えていないマス。
 * 壁は手前のキャラクターを隠しすぎない高さ（height）にする
 */
export type TerrainLookView = {
  floor: { color: string; remembered: string };
  wall: { height: number; color: string; remembered: string };
};

/** 石の色（岩角の洞・灰の深淵） */
const STONE: TerrainLookView = {
  floor: { color: "#d8d0cc", remembered: "#2e2a2c" },
  wall: { height: 0.7, color: "#ffffff", remembered: "#38343f" },
};

/**
 * ダンジョンごとの床と壁の色合い。石の質感はそのままに、少しだけ色を寄せる（水苔は緑、霜は青白）。
 * キャラクターや赤い予告の床が見分けにくくならないよう、明るさは石と同じくらいに保つ
 */
const LOOKS: Readonly<Record<Dungeon, TerrainLookView>> = {
  shallow: STONE,
  deep: STONE,
  moss: {
    floor: { color: "#b0f49c", remembered: "#243024" },
    wall: { height: 0.7, color: "#c4ffb4", remembered: "#2a3c2c" },
  },
  frost: {
    floor: { color: "#d4e8ff", remembered: "#2a303c" },
    wall: { height: 0.7, color: "#e4f4ff", remembered: "#343c4a" },
  },
};

/** ダンジョンの床と壁の色合い */
export const transformTerrainLook = (dungeon: Dungeon): TerrainLookView =>
  LOOKS[dungeon];
