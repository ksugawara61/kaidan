import type { Spawn, Stage } from "../state/types.ts";

/** Tiled（マップエディタ）の JSON のうち、読む部分だけ */
export type TiledMap = {
  width: number;
  height: number;
  tilewidth: number;
  layers: readonly TiledLayer[];
};

type TiledLayer =
  | { type: "tilelayer"; name: string; data: readonly number[] }
  | { type: "objectgroup"; name: string; objects: readonly TiledObject[] }
  | { type: "imagelayer" | "group"; name: string };

type TiledObject = {
  type?: string;
  class?: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

/** gid の上位 3 ビットはタイルの反転。番号だけを取り出す */
const GID_MASK = 0x1fffffff;

/** 飾りのタイル層の名前 */
const DECOR = "飾り";

const SPAWN_KINDS: readonly Spawn["kind"][] = [
  "player",
  "tanuki",
  "koban",
  "goal",
];

const isSpawnKind = (kind: string): kind is Spawn["kind"] =>
  SPAWN_KINDS.some((k) => k === kind);

/** オブジェクトの足元（下辺の中央）を置き場所にする。点のオブジェクトはその位置 */
const toSpawn = (object: TiledObject): Spawn | undefined => {
  const kind = object.class ?? object.type ?? "";
  if (!isSpawnKind(kind)) return undefined;
  return {
    kind,
    x: object.x + object.width / 2,
    y: object.y + object.height,
  };
};

/**
 * Tiled の JSON を面にする。地形は最初のタイル層（タイルセットは 1 つ、firstgid は 1）、
 * 飾りは「飾り」という名前のタイル層、置き物はオブジェクト層の class（古い Tiled では type）で見分ける
 */
export const parseTiled = (json: TiledMap): Stage => {
  const ground = json.layers.find((l) => l.type === "tilelayer");
  const tiles = ground && "data" in ground ? ground.data : [];
  const decor = json.layers.find((l) => l.name === DECOR);
  const decorTiles = decor && "data" in decor ? decor.data : [];
  const spawns = json.layers
    .flatMap((l) => (l.type === "objectgroup" ? l.objects : []))
    .flatMap((o) => toSpawn(o) ?? []);
  return {
    map: {
      width: json.width,
      height: json.height,
      tileSize: json.tilewidth,
      tiles: tiles.map((gid) => gid & GID_MASK),
    },
    decor: decorTiles.map((gid) => gid & GID_MASK),
    spawns,
  };
};
