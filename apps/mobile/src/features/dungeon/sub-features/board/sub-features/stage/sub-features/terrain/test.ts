import type { GameState } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { type TilesView, transformTiles } from "./transform";

/** 横 4 マス × 縦 1 マスの床 */
const field = (): Pick<GameState, "map" | "visible" | "explored"> => ({
  map: { width: 4, height: 1, tiles: ["floor", "floor", "floor", "floor"] },
  visible: [true, true, true, false],
  explored: [true, true, true, false],
});

describe("dungeon-terrain", () => {
  specIt(spec, "scene.tiles", {
    given: {
      desc: "マップの一部だけを探索済みで、その一部が見えている",
      run: () => ({
        ...field(),
        visible: [false, true, true, false],
        explored: [true, true, true, false],
      }),
    },
    when: {
      desc: "3D に並べるマスを決める",
      run: (g) => transformTiles(g),
    },
    yields: [
      {
        desc: "探索済みのマスだけが並ぶ",
        run: (tiles: TilesView) =>
          expect(tiles.map((t) => t.x)).toEqual([0, 1, 2]),
      },
      {
        desc: "今見えているマスだけが明るい",
        run: (tiles: TilesView) =>
          expect(tiles.map((t) => t.lit)).toEqual([false, true, true]),
      },
    ],
  });

  specIt(spec, "terrain.variation", {
    given: {
      desc: "床が横に 3 マス並んでいる",
      run: () =>
        ({
          map: { width: 3, height: 1, tiles: ["floor", "floor", "floor"] },
          visible: [true, true, true],
          explored: [true, true, true],
        }) satisfies Parameters<typeof transformTiles>[0],
    },
    when: {
      desc: "3D に並べるマスの向きと明るさを 2 回決める",
      run: (game) => [transformTiles(game), transformTiles(game)] as const,
    },
    yields: {
      desc: "同じマスは毎回同じ向き（0〜3）と明るさ（1 ± 0.06）になり、マスによって向きが違う",
      run: ([first, second]: readonly TilesView[]) => {
        expect(first).toEqual(second);
        expect(first?.every((t) => [0, 1, 2, 3].includes(t.turn))).toBe(true);
        expect(first?.every((t) => Math.abs(t.shade - 1) <= 0.06)).toBe(true);
        expect(new Set(first?.map((t) => t.turn)).size).toBeGreaterThan(1);
      },
    },
  });
});
