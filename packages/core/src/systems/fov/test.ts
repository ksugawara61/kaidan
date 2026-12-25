import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { index } from "../../domain/grid/grid.ts";
import type { FloorMap, Tile } from "../../domain/state/types.ts";
import { computeFov } from "./fov.ts";
import { spec } from "./spec.ts";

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
});
