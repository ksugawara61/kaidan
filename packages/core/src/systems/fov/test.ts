import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { index } from "../../domain/game/shared/grid/index.ts";
import type { FloorMap, Tile } from "../../domain/game/types.ts";
import { computeFov } from "./fov.ts";
import { spec } from "./spec.ts";
import { computeVision } from "./vision.ts";

/** "#" を壁、"." を床とする文字列の配列からマップを作る */
const parse = (rows: readonly string[]): FloorMap => ({
  width: rows[0]?.length ?? 0,
  height: rows.length,
  tiles: rows.flatMap((row) =>
    [...row].map((c): Tile => (c === "#" ? "wall" : "floor")),
  ),
});

const room = (w: number, h: number) =>
  parse(
    Array.from({ length: h }, (_, y) =>
      y === 0 || y === h - 1 ? "#".repeat(w) : `#${".".repeat(w - 2)}#`,
    ),
  );

describe("fov", () => {
  specIt(spec, "open-room", {
    given: { desc: "壁に囲まれた広い部屋の中央にいる", run: () => room(9, 9) },
    when: {
      desc: "視界を計算する",
      run: (map) => computeFov(map, { x: 4, y: 4 }, 8),
    },
    yields: [
      {
        desc: "半径の内側の床が見える",
        run: (visible, map) => {
          map.tiles.forEach((t, i) => {
            if (t === "floor") expect(visible[i]).toBe(true);
          });
        },
      },
      {
        desc: "部屋を囲む壁が見える",
        run: (visible, map) => {
          expect(visible[index(map, { x: 4, y: 0 })]).toBe(true);
          expect(visible[index(map, { x: 0, y: 4 })]).toBe(true);
        },
      },
    ],
  });

  specIt(spec, "behind-wall", {
    given: {
      desc: "目の前に柱がある",
      run: () =>
        parse([
          "#########",
          "#.......#",
          "#...#...#",
          "#.......#",
          "#########",
        ]),
    },
    when: {
      desc: "視界を計算する",
      run: (map) => computeFov(map, { x: 2, y: 2 }, 8),
    },
    yields: {
      desc: "柱の真後ろのマスは見えない",
      run: (visible: boolean[], map: FloorMap) => {
        expect(visible[index(map, { x: 4, y: 2 })]).toBe(true);
        expect(visible[index(map, { x: 6, y: 2 })]).toBe(false);
      },
    },
  });

  specIt(spec, "radius", {
    given: { desc: "半径より広い部屋にいる", run: () => room(21, 3) },
    when: {
      desc: "視界を計算する",
      run: (map) => computeFov(map, { x: 1, y: 1 }, 5),
    },
    yields: {
      desc: "半径より遠いマスは見えない",
      run: (visible: boolean[], map: FloorMap) => {
        expect(visible[index(map, { x: 6, y: 1 })]).toBe(true);
        expect(visible[index(map, { x: 7, y: 1 })]).toBe(false);
      },
    },
  });

  // 3×3 の部屋（x 1〜3）と、右へ延びる通路（y 2、x 4〜8）
  const corridor = parse([
    "##########",
    "#...######",
    "#.........",
    "#...######",
    "##########",
  ]);
  const ROOMS = [{ x: 1, y: 1, w: 3, h: 3 }];
  const seen = (v: boolean[], x: number, y: number) =>
    v[index(corridor, { x, y })];

  specIt(spec, "vision.room", {
    given: {
      desc: "部屋とそこから延びる通路があり、部屋の隅にいる",
      run: () => ({ x: 1, y: 1 }),
    },
    when: {
      desc: "見えるマスを求める",
      run: (pos) => computeVision(corridor, ROOMS, pos),
    },
    yields: {
      desc: "部屋全体と周りの壁が見え、通路の先は見えない",
      run: (v: boolean[]) => {
        expect(seen(v, 3, 3)).toBe(true);
        expect(seen(v, 0, 0)).toBe(true);
        expect(seen(v, 4, 2)).toBe(true);
        expect(seen(v, 6, 2)).toBe(false);
      },
    },
  });

  specIt(spec, "vision.corridor", {
    given: { desc: "通路の途中にいる", run: () => ({ x: 6, y: 2 }) },
    when: {
      desc: "見えるマスを求める",
      run: (pos) => computeVision(corridor, ROOMS, pos),
    },
    yields: {
      desc: "周り 1 マスだけが見える",
      run: (v: boolean[]) => {
        expect(seen(v, 5, 2)).toBe(true);
        expect(seen(v, 7, 2)).toBe(true);
        expect(seen(v, 4, 2)).toBe(false);
        expect(seen(v, 2, 2)).toBe(false);
      },
    },
  });
});
