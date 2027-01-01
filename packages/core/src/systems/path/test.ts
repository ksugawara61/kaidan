import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { samePos } from "../../domain/game/shared/grid/index.ts";
import type { FloorMap, Pos, Tile } from "../../domain/game/types.ts";
import { nextStepToward } from "./path.ts";
import { spec } from "./spec.ts";

const parse = (rows: readonly string[]): FloorMap => ({
  width: rows[0]?.length ?? 0,
  height: rows.length,
  tiles: rows.flatMap((row) =>
    [...row].map((c): Tile => (c === "#" ? "wall" : "floor")),
  ),
});

const none = () => false;

describe("path", () => {
  specIt(spec, "around-wall", {
    given: {
      desc: "目的地との間に壁がある",
      run: () => parse(["#######", "#.....#", "#.###.#", "#.#...#", "#######"]),
    },
    when: {
      desc: "次の 1 歩を探す",
      run: (map) => nextStepToward(map, { x: 1, y: 3 }, { x: 3, y: 3 }, none),
    },
    yields: {
      desc: "壁を回り込む最短経路の 1 歩目を返す",
      run: (next) => expect(next).toEqual({ x: 1, y: 2 }),
    },
  });

  specIt(spec, "blocked-by-ally", {
    given: {
      desc: "通路をほかの敵がふさいでいる",
      run: () => ({
        map: parse(["#######", "#.....#", "#.###.#", "#.....#", "#######"]),
        ally: { x: 2, y: 1 } satisfies Pos,
      }),
    },
    when: {
      desc: "次の 1 歩を探す",
      run: ({ map, ally }) =>
        nextStepToward(map, { x: 1, y: 1 }, { x: 5, y: 1 }, (p) =>
          samePos(p, ally),
        ),
    },
    yields: {
      desc: "ふさがれたマスには進まない",
      run: (next) => expect(next).toEqual({ x: 1, y: 2 }),
    },
  });

  specIt(spec, "unreachable", {
    given: {
      desc: "目的地が壁で閉じられている",
      run: () => parse(["#####", "#.#.#", "#####"]),
    },
    when: {
      desc: "次の 1 歩を探す",
      run: (map) => nextStepToward(map, { x: 1, y: 1 }, { x: 3, y: 1 }, none),
    },
    yields: {
      desc: "1 歩目を返さない",
      run: (next) => expect(next).toBeUndefined(),
    },
  });
});
