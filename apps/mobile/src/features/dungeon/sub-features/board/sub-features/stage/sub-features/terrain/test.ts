import type { Floor } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  type TilesView,
  transformTerrainLook,
  transformTiles,
} from "./transform";

/** 横 4 マス × 縦 1 マスの床 */
const field = (): Pick<Floor, "map" | "visible" | "explored"> => ({
  map: { width: 4, height: 1, tiles: ["floor", "floor", "floor", "floor"] },
  visible: [true, true, true, false],
  explored: [true, true, true, false],
});

/** "#rrggbb" の赤・緑・青 */
const rgb = (hex: string): number[] =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

/** 色の明るさ（赤・緑・青の平均） */
const luma = (hex: string): number =>
  rgb(hex).reduce((sum, v) => sum + v, 0) / 3;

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

  specIt(spec, "terrain.look", {
    when: {
      desc: "ダンジョンごとの床と壁の色合いを見る",
      run: () => ({
        shallow: transformTerrainLook("shallow"),
        moss: transformTerrainLook("moss"),
        frost: transformTerrainLook("frost"),
        deep: transformTerrainLook("deep"),
      }),
    },
    yields: [
      {
        desc: "岩角の洞と灰の深淵は同じ石の色",
        run: ({ shallow, deep }) => expect(deep).toEqual(shallow),
      },
      {
        desc: "水苔の岩屋は緑に、霜の坑道は青白く寄り、明るさは石と同じくらい",
        run: ({ shallow, moss, frost }) => {
          const [r = 0, g = 0, b = 0] = rgb(moss.floor.color);
          expect(g).toBeGreaterThan(r);
          expect(g).toBeGreaterThan(b);
          const [fr = 0, , fb = 0] = rgb(frost.floor.color);
          expect(fb).toBeGreaterThan(fr);
          expect(
            Math.abs(luma(frost.floor.color) - luma(shallow.floor.color)),
          ).toBeLessThan(24);
          expect(
            Math.abs(luma(moss.floor.color) - luma(shallow.floor.color)),
          ).toBeLessThan(24);
        },
      },
    ],
  });
});
