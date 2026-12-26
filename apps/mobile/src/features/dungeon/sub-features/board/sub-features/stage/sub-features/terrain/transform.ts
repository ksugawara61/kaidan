import type { GameState, Tile } from "@kaidan/core";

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
  game: Pick<GameState, "map" | "visible" | "explored">,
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
