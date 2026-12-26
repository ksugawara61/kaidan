import type { Stage, TileMap } from "@kaidan/dochu-core";

/** 1 枚の絵の切り出し元（sx, sy, sw, sh）と置き場所（x, y）。Skia の Atlas にそのまま渡す */
export type TileView = {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  x: number;
  y: number;
};

/** 背景（遠くの山・町並み）と、地形と飾りのタイル */
export type TerrainView = {
  far: TileView[];
  near: TileView[];
  tiles: TileView[];
};

const TILE = 16;
/** 背景の絵の大きさ（scripts/scenery.mjs）。横につながる */
const BACKGROUND = { width: 512, height: 224 };

/** 画面に入るタイル（地形と飾り）。飾りを先に、地形を後に並べる */
export const transformTiles = (
  stage: Stage,
  options: { camera: number; width: number },
): TileView[] => {
  const { map } = stage;
  const from = Math.max(0, Math.floor(options.camera / TILE));
  const to = Math.min(
    map.width,
    Math.ceil((options.camera + options.width) / TILE) + 1,
  );
  const cols = Array.from(
    { length: Math.max(0, to - from) },
    (_, i) => from + i,
  );
  const layer = (tiles: readonly number[]) =>
    Array.from({ length: map.height }, (_, y) => y).flatMap((y) =>
      cols.flatMap((x) => {
        const id = tiles[y * map.width + x] ?? 0;
        if (id === 0) return [];
        return [
          {
            sx: ((id - 1) % 8) * TILE,
            sy: Math.floor((id - 1) / 8) * TILE,
            sw: TILE,
            sh: TILE,
            x: x * TILE,
            y: y * TILE,
          },
        ];
      }),
    );
  return [...layer(stage.decor), ...layer(map.tiles)];
};

/** 横につながる背景を、カメラの factor 倍の速さで流して画面の幅を埋める */
export const transformParallax = (
  map: TileMap,
  options: { camera: number; factor: number; width: number },
): TileView[] => {
  const { camera } = options;
  const start = -((camera * options.factor) % BACKGROUND.width);
  const count = Math.ceil(options.width / BACKGROUND.width) + 1;
  return Array.from({ length: count }, (_, i) => ({
    sx: 0,
    sy: 0,
    sw: BACKGROUND.width,
    sh: BACKGROUND.height,
    x: Math.round(camera + start + i * BACKGROUND.width),
    y: map.height * map.tileSize - BACKGROUND.height,
  }));
};

/** カメラの位置と画面の幅（面の px）に合わせて、背景を遠いほどゆっくり流し、画面に入るタイルを並べる */
export const transformTerrain = (
  stage: Stage,
  options: { camera: number; width: number },
): TerrainView => ({
  far: transformParallax(stage.map, { ...options, factor: 0.2 }),
  near: transformParallax(stage.map, { ...options, factor: 0.5 }),
  tiles: transformTiles(stage, options),
});
