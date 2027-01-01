import type { GameState } from "@kaidan/core";

/** ミニマップの印。上に描くものほど後ろに並べる */
type MarkKind = "stairs" | "item" | "enemy" | "player";

/** 1 行に続く、探索済みの歩けるマス（壁でないマス） */
type Run = { x: number; y: number; w: number };

/** 行ごとのまとまり（transformMinimapRuns） */
export type MinimapRunsView = Run[];

/** 床の四角（transformMinimapAreas）。h は縦のマスの数 */
export type MinimapAreasView = (Run & { h: number })[];

/** 印（transformMinimapMarks） */
export type MinimapMarksView = { x: number; y: number; kind: MarkKind }[];

/**
 * 盤面に重ねるミニマップ（マス単位）。cols・rows はマップの大きさ。
 * 探索済みの床は四角（area*）にまとめて描き、印（mark*）はその上に 1 マスずつ描く。
 * components の props に渡すので、同じ位置の値を並べた配列にしている
 */
export type MinimapView = {
  cols: number;
  rows: number;
  areaX: number[];
  areaY: number[];
  areaW: number[];
  areaH: number[];
  markX: number[];
  markY: number[];
  markKind: MarkKind[];
};

/**
 * 探索済みの歩けるマスを、行ごとに続いているところでまとめる（上の行から順に並ぶ）。
 * 部屋の端で区切るので、通路が横に出ている行でも部屋の幅のまとまりになる
 */
export const transformMinimapRuns = (
  game: Pick<GameState, "map" | "explored" | "rooms">,
): MinimapRunsView => {
  const { width, tiles } = game.map;
  const room = (x: number, y: number) =>
    game.rooms.findIndex(
      (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h,
    );
  const runs: (Run & { room: number })[] = [];
  tiles.forEach((tile, i) => {
    if (!game.explored[i] || tile === "wall") return;
    const x = i % width;
    const y = (i - x) / width;
    const last = runs.at(-1);
    const r = room(x, y);
    if (last?.y === y && last.x + last.w === x && last.room === r) last.w += 1;
    else runs.push({ x, y, w: 1, room: r });
  });
  return runs.map(({ x, y, w }) => ({ x, y, w }));
};

/**
 * 行ごとのまとまりを、真上の行と同じ幅で続くものどうしで縦にもつなぐ。
 * 部屋はほぼ 1 つの四角になるので、描く部品の数がマスの数より大きく減る
 */
export const transformMinimapAreas = (
  game: Pick<GameState, "map" | "explored" | "rooms">,
): MinimapAreasView => {
  const areas: MinimapAreasView = [];
  for (const run of transformMinimapRuns(game)) {
    const above = areas.find(
      (a) => a.x === run.x && a.w === run.w && a.y + a.h === run.y,
    );
    if (above) above.h += 1;
    else areas.push({ ...run, h: 1 });
  }
  return areas;
};

/** 探索済みのマスの階段・道具・お金、今見えている敵、自分の位置。下に描くものから並ぶ */
export const transformMinimapMarks = (
  game: Pick<
    GameState,
    | "map"
    | "explored"
    | "visible"
    | "hero"
    | "enemies"
    | "items"
    | "goldPiles"
    | "materialPiles"
  >,
): MinimapMarksView => {
  const { map, explored, visible } = game;
  const at = (seen: readonly boolean[]) => (p: { x: number; y: number }) =>
    seen[p.y * map.width + p.x] ?? false;
  const stairs = map.tiles.flatMap((tile, i) =>
    tile === "stairs" && explored[i]
      ? [{ x: i % map.width, y: Math.floor(i / map.width) }]
      : [],
  );
  const things = [...game.items, ...game.goldPiles, ...game.materialPiles].map(
    (t) => t.pos,
  );
  return [
    ...stairs.map((p) => ({ ...p, kind: "stairs" as const })),
    ...things
      .filter(at(explored))
      .map((p) => ({ ...p, kind: "item" as const })),
    ...game.enemies
      .map((e) => e.pos)
      .filter(at(visible))
      .map((p) => ({ ...p, kind: "enemy" as const })),
    { ...game.hero.player.pos, kind: "player" },
  ];
};

/** ミニマップに描く床の四角と印を、components に渡す形にする */
export const transformMinimap = (
  game: Pick<
    GameState,
    | "map"
    | "explored"
    | "visible"
    | "rooms"
    | "hero"
    | "enemies"
    | "items"
    | "goldPiles"
    | "materialPiles"
  >,
): MinimapView => {
  const areas = transformMinimapAreas(game);
  const marks = transformMinimapMarks(game);
  return {
    cols: game.map.width,
    rows: game.map.height,
    areaX: areas.map((a) => a.x),
    areaY: areas.map((a) => a.y),
    areaW: areas.map((a) => a.w),
    areaH: areas.map((a) => a.h),
    markX: marks.map((m) => m.x),
    markY: marks.map((m) => m.y),
    markKind: marks.map((m) => m.kind),
  };
};
